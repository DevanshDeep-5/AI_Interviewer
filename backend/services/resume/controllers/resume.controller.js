

// pdf  ---->  pdf Storage  ---> text ---> llm ---> agent ---> promt ---> data ---> save mongoDb ---> redis -->pdf delete ---> resume data ( score , missing skills , recommen.)

import redis from "../../../shared/redis/redis.js";
import { resumeAgent } from "../agents/resume.agent.js";
import extractText from "../config/pdf.js";
import Resume from "../models/resume.model.js";
import fs from "fs"


const toReadableString = (item) => {
    if (typeof item === "string") return item.trim();
    if (item == null) return "";
    if (Array.isArray(item)) {
        return item.map(toReadableString).filter(Boolean).join("; ");
    }
    if (typeof item === "object") {
        return Object.values(item).map(toReadableString).filter(Boolean).join(" | ");
    }
    return String(item).trim();
};

const toStringArray = (value) => {
    if (!Array.isArray(value)) {
        return value ? [toReadableString(value)].filter(Boolean) : [];
    }
    return value.map(toReadableString).filter(Boolean);
};

export const uploadResume = async (req,res) => {
    const file = req.file;
    try {
        if(!file){
            return res.status(400).json({
                success:false,
                message:"Resume PDF is required"
            })
        }
        const userId = req.headers["x-user-id"];

          if(!userId){
            return res.status(400).json({
                success:false,
                message:"UserId is required"
            })
        }

        const resumeText = await extractText(file.path)

        const aiResponse = await resumeAgent(resumeText)

        const rawResumeData = JSON.parse(aiResponse)

        const resumeData = {
            ...rawResumeData,
            skills: toStringArray(rawResumeData.skills),
            projects: toStringArray(rawResumeData.projects),
            education: toStringArray(rawResumeData.education),
            experience: toStringArray(rawResumeData.experience),
            strengths: toStringArray(rawResumeData.strengths),
            weaknesses: toStringArray(rawResumeData.weaknesses),
            missingSkills: toStringArray(rawResumeData.missingSkills),
            recommendations: toStringArray(rawResumeData.recommendations),
        }

        let resume = await Resume.findOne({userId})

        if(resume){
            Object.assign(resume,{
                ...resumeData,
                extractedText:resumeText

            }    
            )
            await resume.save()
        }else{
            resume = await Resume.create({
                userId,
                extractedText:resumeText,
                ...resumeData
            })
        }

        await redis.set(`resume:${userId}`,JSON.stringify(resume));

        await fs.unlinkSync(file.path);

        return res.status(200).json({
            success:true,
            message:"Resume analyzed successfully",
            data:resume
        })

        
    } catch (error) {
        console.log(error)

        if(file?.path && fs.existsSync(file.path)){
            fs.unlinkSync(file.path);
        }
        return res.status(500).json({
            success:false,
            message:error.message,
        })
        
    }
}


export const getResume = async (req,res) => {
    try {
        const userId = req.headers["x-user-id"];

    const cache = await redis.get(`resume:${userId}`)

    if(cache){
        return res.status(200).json({
            success:true,
            source:"redis",
            data:JSON.parse(cache)
        })
    }
    const resume = await Resume.findOne({userId})

    if(!resume){
        return res.status(404).json({
            success:false,
            message:"resume not found"
        })
    }

    await redis.set(`resume:${userId}`,JSON.stringify(resume));
   

     return res.status(200).json({
            success:true,
            source:"mongoDb",
            data:resume
        })
        
    } catch (error) {
        console.log(error)
         return res.status(500).json({
            success:false,
            message:error.message,
        })
    }
    


}