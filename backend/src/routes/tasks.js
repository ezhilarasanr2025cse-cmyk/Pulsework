import {Router} from "express"
import multer from "multer"
import Task from "../models/Task.js"
import WsUserMap from "../models/wsUserMap.js"
import cloudinary from "../config/cloudinary.js"
const router=Router()

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    callback(null, file.mimetype.startsWith("image/"));
  },
});

const uploadToCloudinary = (file) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "pulseworks/tasks", resource_type: "auto" },
      (error, result) => (error ? reject(error) : resolve(result))
    );
    stream.end(file.buffer);
  });

const createWorkspaceTask = async (req, res) => {
  const userId = req.user.userId;
  const workspaceId = req.body?.workspaceId ?? req.body?.workspace;
  const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";

  if (!workspaceId || !title) {
    return res.status(400).json({ message: "workspaceId and title are required." });
  }

  try {
    const isMember = await WsUserMap.findOne({ userId, workspaceId });
    if (!isMember) {
      return res.status(403).json({ message: "You are not a member of this workspace." });
    }

    const task = await Task.create({
      title,
      description: typeof req.body.description === "string" ? req.body.description : "",
      status: req.body.status ?? "To do",
      owner:
        typeof req.body.owner === "string" && req.body.owner.trim()
          ? req.body.owner.trim()
          : String(userId),
      userId,
      workspace: workspaceId,
      taskVisibility: "public",
    });

    const { broadcastEvent } = req.app.get("workspaceHandler");
    try {
      await broadcastEvent(userId, workspaceId, "new_task", task);
    } catch (error) {
      // Keep the task saved even if a live socket broadcast is temporarily unavailable.
      console.error("Workspace task broadcast failed:", error.message);
    }

    return res.status(201).json({ message: "Workspace task created.", task });
  } catch (error) {
    const statusCode = error.name === "ValidationError" || error.name === "CastError" ? 400 : 500;
    return res.status(statusCode).json({ message: error.message || "Unable to create workspace task." });
  }
};

router.post("/wsTask", createWorkspaceTask);
router.post("/wsTask.js", createWorkspaceTask);

// let tasks=[
//     {
//     id:1,
//     title:"Study js",
//     description:"",
//     status:"todo",
//     owner:"Alex"
//     },{
//         id:2,
//         title:"Create Frontend Modules",
//         description:"",
//         status:"todo",
//         owner:"Alex"
//     }
// ]

// let nextId=3
router.get('/',(req,res)=>{
    Task.find({userId:req.user.userId}).then((result)=>{
        console.log('res =>',res)
        res.json(result)
    }).catch((err)=>{
        console.log('err =>',err)
        res.status(400).json(err)
    })
});

router.get('/:id',(req,res)=>{
    Task.findOne({_id: req.params.id, userId: req.user.userId}).then((result)=>{
        if (!result) return res.status(404).json({message: "Task not found"});
        res.json(result)
    }).catch((err)=>{
        res.status(404).json({error:err})
    })
});

router.post("/:id/attachments", upload.single("attachment"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "Choose an image to upload." });
  }

  try {
    const task = await Task.findOne({ _id: req.params.id, userId: req.user.userId });
    if (!task) return res.status(404).json({ message: "Task not found" });

    const uploaded = await uploadToCloudinary(req.file);
    const attachment = {
      name: req.file.originalname,
      url: uploaded.secure_url,
      publicId: uploaded.public_id,
      resourceType: uploaded.resource_type,
      format: uploaded.format,
      bytes: uploaded.bytes,
    };

    task.attachments.push(attachment);
    await task.save();
    res.status(201).json({ attachment: task.attachments.at(-1) });
  } catch (err) {
    res.status(400).json({ message: err.message || "Unable to upload attachment." });
  }
});

router.post("/",(req,res)=>{
  const {title,description='',status='To do',owner}=req.body
  Task.insertOne({
    title:title,
    description:description,
    status:status,
    owner:owner,
    userId:req.user.userId
  })
    .then((result)=>{
        res.status(201).json(result)
    }).catch((err)=>{
        res.status(400).json({message: err.message})
    })
})

router.delete('/:id',(req,res)=>{
    Task.findByIdAndDelete(req.params.id).then((result)=>{
        if(!result)
        {
            res.status(404).json({message:"Task not found"})
        }
        res.json({message:"Deleted successfully",tasks:result})
    }).catch((err)=>{
        res.status(400).json({error: err})
    })
});

router.put("/:id", (req, res) => {
  Task.findByIdAndUpdate(
    req.params.id,
    {$set: req.body},
    { returnDocument: "after",runValidators:true }
  )
    .then((result) => {
      if (!result) {
        return res.status(404).json({ message: "Task not found" });
      }

      res.json({
        message: "Task updated successfully",
        task: result
      });
    })
    .catch((err) => {
      res.status(400).json({ error: err.message });
    });
});


export default router;
