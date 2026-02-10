const express = require("express")
const { getStudents, getUser} = require("../controllers/userController")

const userRouter = express.Router();


// User routes
userRouter.get("/users", getStudents);
userRouter.get("/user/:id", getUser);



module.exports = userRouter;