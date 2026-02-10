const express = require('express');
const app = express();
const cors = require('cors');
const morgan = require('morgan');
require('dotenv').config();
require("./configs/connetToDb")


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