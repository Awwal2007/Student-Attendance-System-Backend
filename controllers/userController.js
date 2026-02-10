const userModel = require("../models/user")


const getStudents = async(req, res, next) => {
    try {
        const users = await userModel.find({role: "student"})

        if(!users){
            return res.status(404).json({
                status: "error",
                message: "Users not found"
            })
        }

        res.status(200).json({
            status: "success",
            message: "Users fetched successfully",
            data: users
        })
    } catch (error) {
        console.log(error)
        next(error)
    }
}

const getUser = async(req, res, next) => {
    try {
        const user = await userModel.findById(req.params.id)

        if(!user){
            return res.status(404).json({
                status: "error",
                message: "User not found"
            })
        }

        res.status(200).json({
            status: "success",
            message: "User fetched successfully",
            data: user
        })

    } catch (error) {
        console.log(error);
        next(error)
    }
}

module.exports = { getStudents, getUser }