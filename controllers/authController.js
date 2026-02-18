const userModel = require("../models/user");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");

const signup = async (req, res, next) => {
    const { name, email, password } = req.body;
    try {

        if (!name || !email || !password) {
            return res.status(400).json({ status: "error", message: "Name, email and password are required" });
        }


        const emailRegex = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ status: "error", message: "Invalid email format" });
        }

        if (password.length < 6) {
            return res.status(400).json({ status: "error", message: "Password must be at least 6 characters" });
        }

        const existingUser = await userModel.findOne({ email });

        if (existingUser) {
            return res.status(409).json({ status: "error", message: "User already exists" });
        }

        const salt = await bcrypt.genSalt(10);

        const hashedPassword = await bcrypt.hash(password, salt);

        const verificationExp = Date.now() + 3600000;
        const verificationToken = crypto.randomBytes(32).toString("hex");

        const user = await userModel.create({ name, email, password: hashedPassword, verificationToken, verificationExp });

        if (!user) {
            return res.status(500).json({ status: "error", message: "User not created" });
        }


        const safeUser = { id: user._id, name: user.name, email: user.email };

        res.status(201).json({ status: "success", message: "User created successfully", data: safeUser });
    } catch (error) {
        console.log(error)
        next(error);
    }
};

const login = async (req, res, next) => {
    const { email, password } = req.body;
    try {
        const user = await userModel.findOne({ email })

        if(!user){
            return res.status(401).json({
                status: "error",
                message: "email or password is incorrect"
            })
        }

        const isMatch = await bcrypt.compare(password, user.password)

        if(!isMatch){
            return res.status(401).json({
                status: "error",
                message: "email or password is incorrect"
            })
        }

        const token = jwt.sign(
            { id: user._id, role: user.role, name: user.name },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXP || '1d' }
        );


        const cookieOptions = {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'Strict',
            maxAge: process.env.JWT_COOKIE_EXPIRES_MS ? parseInt(process.env.JWT_COOKIE_EXPIRES_MS, 10) : 24 * 60 * 60 * 1000
        };

        res.cookie('token', token, cookieOptions);

        const safeUser = { id: user._id, name: user.name, email: user.email, role: user.role };

        return res.status(200).json({ status: 'success', message: 'Logged in successfully', data: safeUser });
    } catch (error) {
        console.log(error);
        next(error)
    }
}

const logout = (req, res) => {
    const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'Strict'
    };

    // Clear cookie by setting it to an empty value and immediate expiry
    res.clearCookie('token', cookieOptions);
    return res.status(200).json({ status: 'success', message: 'Logged out successfully' });
}



module.exports = { signup, login, logout };