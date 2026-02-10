

const jwt = require("jsonwebtoken");

const isLoggedIn = (req, res, next) => {
    try {
        if (req.cookies.token) {
            req.user = jwt.verify(req.cookies.token, process.env.JWT_SECRET);
            next();
        } else {
            return res.status(401).json({
                status: "error",
                message: "Unauthorized"
            });
        }
    } catch (error) {
        return res.status(401).json({
            status: "error",
            message: "Invalid or expired token"
        });
    }
};

module.exports = isLoggedIn;