const SECURITY_KEY = process.env.SECURITY_KEY;
const jwt = require("jsonwebtoken");


const verifyToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        result: 'false',
        msg: "Access denied. No token provided"
      });
    }
	
    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, SECURITY_KEY);
		

    req.user = decoded; // { userId, email }
    next();

  } catch (error) {
    return res.status(401).json({
      result: 'false',
      msg: "Invalid or expired token"
    });
  }
};

module.exports = verifyToken;   // ✅ EXPORT FIXED
