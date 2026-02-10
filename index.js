const express = require('express');
const app = express();
const cors = require('cors');
const morgan = require('morgan');
require('dotenv').config();
require("./configs/connetToDb")
const authRouter = require("./routes/authRouters");
const userRouter = require("./routes/userRouters");


app.use(express.json())

app.use(cors({
    origin: "*"
}))

app.use(morgan("dev"))

const PORT = process.env.PORT

app.listen(PORT, () => {
    console.log(`Listen to port ${PORT}`)
})


app.get("/", (req, res)=> {
    res.send("Welcome to School Attendance Api version 1.0")
})

app.use("/api/auth", authRouter);

app.use("/api/user", userRouter);