const mongoose = require("mongoose")
require("dotenv").config()



async function connectDB() {
    try {
        const isConnect = await mongoose.connect(process.env.MONGO_URI)

        if(isConnect){
            console.log("Mongodb Connected Successfully")
        }
    } catch (error) {
        console.log("Mongodb Connection Failed", error);        
    }
}

connectDB()

module.exports = connectDB;


