const express = require('express');
const app = express();
const cors = require('cors');
const morgan = require('morgan');
require('dotenv').config();
require("./configs/connetToDb")
const authRouter = require("./routes/authRoutes");
const classRouter = require('./routes/classRoutes');
const studentRouter = require('./routes/studentRoutes');
const attendanceRouter = require('./routes/attendanceRoutes');


app.use(express.json())

app.use(cors({
    origin: "*"
}))

app.use(morgan("dev"))

app.use('/api/auth', authRouter)
app.use('/api/classes', classRouter);
app.use('/api/students', studentRouter);
app.use('/api/attendance', attendanceRouter);


const PORT = process.env.PORT

app.listen(PORT, () => {
    console.log(`Listen to port ${PORT}`)
})
