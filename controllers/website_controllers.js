const jwt = require('jsonwebtoken');
const jwksClient = require("jwks-rsa");
const  { io } =require("socket.io-client");

const {
  userModel,
  orderModel,
  messageModel,
  transactionModel,
  shareModel,
  commentModel,
  likeModel,
 communityModel,
 positionModel,

} = require('../models/user_models.js');

const {
  privacyPolicyModel,
  termsConditionModel,
  contactUsModel,
  aboutUsModel,
  bannerModel,
  newsModel,
  announcementModel,
  noticeBoardModel,
} = require('../models/admin_models.js');


       
const mongoose=require('mongoose');
const { OAuth2Client } = require("google-auth-library");
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);


const nodemailer = require("nodemailer");
const bcrypt = require('bcrypt');
const axios = require('axios');


const SECURITY_KEY = process.env.SECURITY_KEY;


const cron = require("node-cron");


// Runs every day at midnight
cron.schedule("0 0 * * *", async () => {
  try {
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const result = await messageModel.deleteMany({
      room: "GLOBAL_CHAT",
      createdAt: { $lt: cutoff }
    });

    console.log(`Cron: Deleted ${result.deletedCount} old chat messages`);
  } catch (err) {
    console.error("Cron delete error:", err);
  }
});



const User_SignUp = async (req, res) => {

  try {
    const { email, password } = req.body;
    // Check missing fields
    if (!email || !password) {
      return res.status(400).json({
        result: 'false',
        msg: "Email and password are required"
      });
    }

    // Check if email already exists
    const userExist = await userModel.findOne({ email });

    if (userExist) {
      return res.status(400).json({
        result: 'false',
        msg: "This email already exists. Please go to Login page"
      });
    }

    // Hash password
    const hashPassword = await bcrypt.hash(password, 10);

    // Create new user
    const newUser = new userModel({
      email,
      password: hashPassword
    });

    const savedUser = await newUser.save();

    // Generate JWT Token
    const token = jwt.sign(
      { userId: savedUser._id, email: savedUser.email },
      SECURITY_KEY,
      { expiresIn: '730d' }
    );

    // Success Response
    return res.status(200).json({
      result: 'true',
      msg: "User registered successfully",
      token: token,
      data: savedUser
    });

  } catch (error) {
    console.log(error.message);
    return res.status(500).json({
      result: 'false',
      msg: error.message
    });
  }
};





//create user login api
const User_Login = async (req, res) => {

  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        result: 'false',
        msg: "Email and password are required"
      });
    }

    // Check if user exists
    const user = await userModel.findOne({ email });
    if (!user) {
      return res.status(400).json({
        result: 'false',
        msg: "User not found. Please register first."
      });
    }

    // Compare hashed passwords
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({
        result: 'false',
        msg: "Incorrect password"
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id, email: user.email },
      SECURITY_KEY,
      { expiresIn: '730d' }
    );

    // Success Response
    return res.status(200).json({
      result: 'true',
      msg: "Login successful",
      token: token,
      data: user
    });

  } catch (error) {
    console.log(error.message);
    return res.status(500).json({
      result: 'false',
      msg: error.message
    });
  }
};


//create user profile api
const getUser_Profile = async (req, res) => {
  try {
    // Get user ID from token
    const userId = req.user.userId;
    // Fetch user
    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({
        result: 'false',
        msg: "User not found",

      });
    }

    res.status(200).json({
      result: 'true',
      msg: "User data got successfully",
      data: user
    });



  } catch (err) {
    res.status(500).json({
      result: false,
      message: err.message
    })
  }

};




const Update_Password = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;

    // Validate fields
    if (!oldPassword || !newPassword) {
      return res.status(400).json({
        result: 'false',
        msg: "oldPassword and newPassword are required"
      });
    }

    // Get user ID from token
    const userId = req.user.userId;

    // Fetch user
    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({
        result: 'false',
        msg: "User not found"
      });
    }

    // Check old password
    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({
        result: 'false',
        msg: "Old password is incorrect"
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    user.password = hashedPassword;
    await user.save();

    return res.status(200).json({
      result: 'true',
      msg: "Password updated successfully"
    });

  } catch (error) {
    console.log(error.message);
    return res.status(500).json({
      result: 'false',
      msg: error.message
    });
  }
};


// UPDATE USER PROFILE
const Update_User = async (req, res) => {
  try {
    const userId = req.user.userId; // coming from token middleware

    const { name, gender, address } = req.body;

    // Find user by ID
    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({
        result: "false",
        msg: "User not found"
      });
    }

    // Update fields
    if (name) user.name = name;
    if (gender) user.gender = gender;
    if (address) user.address = address;
    if (req.file) user.user_image = req.file.filename;

    const updatedUser = await user.save();

    return res.status(200).json({
      result: "true",
      msg: "Profile updated successfully",
      data: updatedUser
    });

  } catch (error) {
    return res.status(500).json({
      result: "false",
      msg: error.message
    });
  }
};




// ==================== Request Forgot Password ====================
function generateSixDigitNumber() {
  return Math.floor(100000 + Math.random() * 900000);
}


// ==================== Request Forgot Password ====================
const Forgot_Password = async (req, res) => {
  try {
    const { email } = req.body;

    // 1️⃣ Validation
    if (!email) {
      return res.status(400).json({
        result: false,
        msg: "Email is required",
      });
    }

    // 2️⃣ Check user
    const user = await userModel.findOne({ email });
    if (!user) {
      return res.status(404).json({
        result: false,
        msg: "User not found",
      });
    }

    // 3️⃣ Generate OTP
    const otp = generateSixDigitNumber();

    // (Optional but recommended)
    // Save OTP in DB with expiry
    user.resetOtp = otp;
    user.otpExpiry = Date.now() + 10 * 60 * 1000; // 10 minutes
    await user.save();

    // 4️⃣ Email Transporter
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    // 5️⃣ Email Content
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: user.email,
      subject: "Forgot Password - OTP Verification",
      html: `
        <h3>Password Reset OTP</h3>
        <p>Your OTP is:</p>
        <h2>${otp}</h2>
        <p>This OTP will expire in 10 minutes.</p>
      `,
    };

    // 6️⃣ Send Email
    await transporter.sendMail(mailOptions);

    return res.status(200).json({
      result: true,
      msg: "OTP sent to email",
      userId: user._id,
      email: user.email,
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      result: false,
      msg: "Internal Server Error",
    });
  }
};



const Reset_Password = async (req, res) => {
  try {
    const {newPassword,email } = req.body;

    if (!newPassword || !email) {
      return res.status(400).json({
        result: "false",
        msg: "email and newPassword are required"
      });
    }


    const user = await userModel.findOne({email:email});
    if (!user) {
      return res.status(404).json({
        result: "false",
        msg: "User not found"
      });
    }

    // Hash new password
    const hashPassword = await bcrypt.hash(newPassword, 10);

    user.password = hashPassword;
    await user.save();

    return res.status(200).json({
      result: "true",
      msg: "Password reset successfully"
    });

  } catch (error) {
    console.log(error.message);
    return res.status(401).json({
      result: "false",
      msg: error.message
    });
  }
};

const Verify_Otp = async (req, res) => {
  const { email, otp } = req.body;

  const user = await userModel.findOne({
    email,
    resetOtp: otp,
    otpExpiry: { $gt: Date.now() }
  });

  if (!user) {
    return res.status(400).json({
      result: false,
      msg: "Invalid or expired OTP"
    });
  }

  res.json({
    result: true,
    msg: "OTP verified"
  });
};


//create privacy policy api 
const Privacy_Policy = async (req, res) => {
  try {
    const result = await privacyPolicyModel.findOne({})
    if (!result || result.length == 0) {
      res.status(400).json({
        result: 'false',
        msg: 'record not found'
      })
    } else {
      res.status(200).json({
        result: 'true',
        msg: 'privacy policy data get successfully..',
        data: result
      })
    }
  } catch (error) {
    console.log(error.message)
    res.status(500).json({
      result: 'false',
      msg: 'Internal Server Error'
    })
  }
}


//create terms condition api
const Terms_Condition = async (req, res) => {
  try {
    const result = await termsConditionModel.findOne({})
    if (!result || result.length == 0) {
      res.status(400).json({
        result: 'false',
        msg: 'record not found'
      })
    } else {
      res.status(200).json({
        result: 'true',
        msg: 'terms  condition data get successfully..',
        data: result
      })
    }
  } catch (error) {
    console.log(error.message);
    res.status(500).json({
      result: 'false',
      msg: 'Internal Server Error'
    })
  }
}


//create about us api
const About_Us = async (req, res) => {
  try {
    const result = await aboutUsModel.findOne({})
    if (!result || result.length == 0) {
      res.status(400).json({
        result: 'false',
        msg: 'record not found'
      })
    } else {
      res.status(200).json({
        result: 'true',
        msg: 'about us data get  successfully',
        data: result
      })
    }
  } catch (error) {
    console.log(error.message)
    res.status(500).json({
      result: 'false',
      msg: 'Internal Server Error'
    })
  }
}


//create about us api
const contactUs = async (req, res) => {
  try {
    const result = await contactUsModel.findOne({})
    if (!result || result.length == 0) {
      res.status(400).json({
        result: 'false',
        msg: 'record not found'
      })
    } else {
      res.status(200).json({
        result: 'true',
        msg: 'Contact us data get  successfully',
        data: result
      })
    }
  } catch (error) {
    console.log(error.message)
    res.status(500).json({
      result: 'false',
      msg: 'Internal Server Error'
    })
  }
}


// UPDATE USER STATUS (ACTIVE / INACTIVE)
const updateUserStatus = async (req, res) => {
  try {
    const userId = req.user.userId; // logged-in user ID

    const user = await userModel.findById(userId);

    if (!user) {
      return res.status(404).json({
        result: "false",
        msg: "User not found"
      });
    }

    // Toggle active status
    const newStatus = !user.active_status;

    const updatedUser = await userModel.findByIdAndUpdate(
      userId,
      { active_status: newStatus },
      { new: true }
    );

    res.status(200).json({
      result: "true",
      msg: `User status updated to ${newStatus ? "active" : "inactive"}`,
      user: updatedUser
    });

  } catch (error) {
    res.status(500).json({
      result: "false",
      msg: "Failed to update user status",
      error: error.message
    });
  }
};


// third party api 
const BINANCE_ORDERBOOK_REST =
  "https://api.binance.com/api/v3/depth?symbol=BTCUSDT&limit=50";
 
const BINANCE_TRADES_REST =
  "https://api.binance.com/api/v3/trades?symbol=BTCUSDT&limit=20";
 
// -----------------------------
// REST API: OrderBook Snapshot
// -----------------------------
const orderbook= async (req, res) => {
  try {
    const r = await axios.get(BINANCE_ORDERBOOK_REST);
    res.json(r.data);
  } catch (err) {
    res.status(500).json({ error: err.message  });
  }
};                                                                                        
                                                                                     
// -----------------------------                       
// REST API: Recent Trades
// -----------------------------
const trades =async (req, res) => {
  try {
    const r = await axios.get(BINANCE_TRADES_REST);
    res.json(r.data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


// SELECT COINS
const getSelectedCoins = async (req, res) => {
  try {
    const allowedCoins = ["BTCUSDT", "ETHUSDT", "SOLUSDT", "BNBUSDT"];

    const { data } = await axios.get("https://api.binance.com/api/v3/ticker/24hr");

    // filter only your selected coins
    const filtered = data.filter((item) => allowedCoins.includes(item.symbol));

    return res.status(200).json({
      success: true,
      data: filtered
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch coin data",
      error: error.message
    });
  }
};

 
//create order
const createOrder = async (req, res) => {
  try {
    const { symbol, type, side, price, qty,status,leverage,marginMode,riskAmountPercantage } = req.body;
    if(!qty){
      res.send("symbol, type, side, price, qty, status,leverage,marginMode,riskAmountPercantage")
    }
    const userId = req.user.userId;
    // Ensure numbers
    const P = Number(price);
    const Q = Number(qty);
    const L = Number(leverage);

    // 1️⃣ Margin
    const margin = (P * Q) / L;
 
    
    // 2️⃣ Wallet
    const wallet = await userModel.findById(userId);
    if (!wallet) return res.status(404).json({ message: "Wallet not found" });

    if (wallet.available < margin) {
      return res.status(400).json({ message: "Insufficient balance" });
    }

    // Deduct margin (both modes deduct initial margin)
    wallet.available -= margin;
    wallet.marginUsed += margin;
    await wallet.save();

    // 3️⃣ Loss allowed
    let lossAllowed;
    if (marginMode === "ISOLATED") {
      lossAllowed = margin;
    } else {
      lossAllowed = wallet.blance * (Number(riskAmountPercantage) / 100);
    }

     /* ===============================
       6️⃣ CALCULATE LIQUIDATION PRICE
    =============================== */
   
    // 4️⃣ Liquidation Price (CORRECT DIRECTION)
    let liquidationPrice;
    if (side === "buy") {
      liquidationPrice = P - (lossAllowed / Q);
    } else {
      liquidationPrice = P + (lossAllowed / Q);
    }

    // keep 2 decimals
    liquidationPrice = Number(liquidationPrice.toFixed(2));

 
    const   order =   await orderModel.create({
            userId,
            symbol,
            type,
            qty: Q,
            side,
            price: P,
            status,
            leverage: L,
            margin,
            liquidationPrice,
            marginMode,
            lossAllowed,
            marginUsed: margin,

          });
       
       if (status === "filled" && type==="market") {
      
        // Transaction Entry
        const position = new positionModel({
          userId,
          marginMode,
          type,
          side,
          symbol,
          qty: Q,
          entryPrice: P,
          markPrice: P,
          leverage: L,
          marginUsed: margin,
          margin,
          liquidationPrice,
          unrealizedPnL: 0,
          realizedPnL: 0,
          lossAllowed,
        });
        await position.save();
      }
  
    // FINAL RESPONSE
    // ==========================
    res.status(201).json({
      success: true,
      message: "Order created successfully",
      data:order
    });
 
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
 

const getUserOrders = async (req, res) => {
  try {
    const userId = req.user.userId;

    // today range
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const orders = await orderModel.find({
      userId,
      status:"open",
      createdAt: {
        $gte: startOfDay,
        $lte: endOfDay
      }
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: orders
    });

  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};


const updateOrderStatus = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { orderId, price, qty, riskAmountPercantage } = req.body;

    if (!orderId || !price || !qty) {
      return res.status(400).json({
        success: false,
        message: "orderId, price ,riskAmountPercantage and qty are required",
      });
    }

    /* ===============================
       1️⃣ FIND ORDER
    =============================== */
    const order = await orderModel.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    // ownership check
    if (order.userId.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized action",
      });
    }

   
    /* ===============================
       2️⃣ FIND USER WALLET
    =============================== */
    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    /* ===============================
       3️⃣ CALCULATE NEW MARGIN
    =============================== */
    const P = Number(price);
    const Q = Number(qty);
    const L = Number(order.leverage);

    const newMargin = (P * Q) / L;
    const oldMargin = order.margin;
    const marginDiff = newMargin - oldMargin;

    // validate wallet
    if (marginDiff > 0 && user.available < marginDiff) {
      return res.status(400).json({
        success: false,
        message: "Insufficient available balance",
      });
    }

    /* ===============================
       4️⃣ UPDATE WALLET (DELTA ONLY)
    =============================== */
    user.available -= marginDiff;
    user.marginUsed += marginDiff;
    await user.save();

    /* ===============================
       5️⃣ LOSS ALLOWED
    =============================== */
    let lossAllowed;

    if (order.marginMode === "ISOLATED") {
      lossAllowed = newMargin;
    } else {
      lossAllowed =
        user.blance * (Number(riskAmountPercantage || 50) / 100);
    }

    /* ===============================
       6️⃣ LIQUIDATION PRICE
    =============================== */
    let liquidationPrice;

    if (order.side === "buy") {
      // LONG
      liquidationPrice = P - lossAllowed / Q;
    } else {
      // SHORT
      liquidationPrice = P + lossAllowed / Q;
    }

    liquidationPrice = Number(liquidationPrice.toFixed(2));

    /* ===============================
       7️⃣ UPDATE ORDER
    =============================== */
    const updatedOrder = await orderModel.findByIdAndUpdate(
      orderId,
      {
        price: P,
        qty: Q,
        margin: newMargin,
        lossAllowed,
        liquidationPrice,
      },
      { new: true }
    );

    return res.status(200).json({
      success: true,
      message: "Order updated successfully",
      data: updatedOrder,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};




// GET /messages
const getMessages = async (req, res) => {
  try {
    const messages = await messageModel.find({ room: "GLOBAL_CHAT" })
      .sort({ createdAt: -1 })
      .limit(40)
      .lean();

    return res.status(200).json({
      status: true,
      messages: messages.reverse(),
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: "Error fetching messages",
      error: error.message,
    });
  }
};


const refillBalance = async (req, res) => {
  const userId = req.user.userId;
  const user = await userModel.findById(userId);

  const today = new Date().toDateString();
  const last = user.lastRefillAt
    ? new Date(user.lastRefillAt).toDateString()
    : null;

  // Allow refill only once per day
  if (last === today) {
    return res.status(400).json({
      status: false,
      message: "You already claimed today's refill.",
    });
  }
  //transactions
   const insertTransactionData=new transactionModel({
    userId,
    type:"refill",
    amount:50000,
    balanceBefore:user.blance,
    balanceAfter:user.blance + 50000,
    
  });
   await insertTransactionData.save();

  // Add 100,000 USDT Virtual
  user.blance += 50000;
  user.available += 50000;
  user.lastRefillAt = new Date();

  await user.save();




  res.status(200).json({
    status: true,
    message: "Balance refilled successfully.",
    newBalance: user.blance,
  });
};


// GET USER TRANSACTION HISTORY
const getTransactionHistory = async (req, res) => {
  try {
    const userId = req.user.userId;

    // today range
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const orders = await orderModel.find({
      userId,
      status:"filled",
      createdAt: {
        $gte: startOfDay,
        $lte: endOfDay
      }
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: orders
    });

  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
  


const cancelOrder = async (req, res) => {
  try {
    const userId = req.user.userId;          
    const orderId = req.body.orderId;

    if(!orderId){
      return res.send("orderId is required")
    }
    // 1️⃣ Find order
    const order = await orderModel.findById(orderId);

    if (!order) {
      return res.status(404).json({
        status: false,
        message: "Order not found.",
      });
    }

    //find user
    // 1️⃣ Find order
    const user = await userModel.findById(userId);

    if (!user) {
      return res.status(404).json({
        status: false,
        message: "User not found.",
      });
    }

    // 4️⃣ Cancel order
    order.status = "cancelled";
    await order.save();
    //update wallet available
    user.available += order.margin;
    user.marginUsed -= order.margin;
    await user.save();

    return res.status(200).json({
      status: true,
      message: "Order cancelled successfully.",
      data: order,
    });

  } catch (error) {
    return res.status(500).json({
      status: false,
      message: "Server error.",
      error: error.message,
    });
  }
};



const filterOrderList = async (req, res) => {
  try {
    const userId = req.user.userId;
   const  {status}=req.body;   
   if(!status){
    return res.status(400).json({
      result:false,
      message:"status is required"
    })
   }       
    
    // 1️⃣ Find order
    const order = await orderModel.find({userId,status}).sort({createdAt:-1}).limit(200).lean();


    return res.status(200).json({
      status: true,
      message: "Order fatched successfully.",
      data: order,
    });

  } catch (error) {
    return res.status(500).json({
      status: false,
      message: "Server error.",
      error: error.message,
    });
  }
};


// Allowed symbols
const allowedCoins = ["BTCUSDT", "ETHUSDT", "SOLUSDT", "BNBUSDT"];


// ---------------------------
// AUTO EXECUTE ORDER ENGINE
// ---------------------------

const autoExecuteOrders = async (req, res) => {
  try {
    // ---------------------------------------------------
    // 1) GET LIVE MARKET PRICE FROM BINANCE
    // ---------------------------------------------------
    const { data } = await axios.get(
      "https://api.binance.com/api/v3/ticker/24hr"
    );

    // FILTER ONLY ALLOWED COINS
    const marketData = data.filter((c) =>
      allowedCoins.includes(c.symbol)
    );

    // Convert Binance format → { symbol: price }
    const priceMap = {};
    for (const item of marketData) {
      const price = parseFloat(item.lastPrice);
      if (!isNaN(price)) {
        priceMap[item.symbol] = price;
      }
    }

    // ---------------------------------------------------
    // 2) GET ALL OPEN ORDERS
    // ---------------------------------------------------
    const orders = await orderModel.find({ status: "open" });

    if (!orders.length) {
      return res.status(200).json({
        success: true,
        message: "No open orders found",
      });
    }

    const results = [];

    // ---------------------------------------------------
    // 3) PROCESS EACH ORDER
    // ---------------------------------------------------
    for (const order of orders) {
      const symbol = order.symbol;
      const orderPrice = parseFloat(order.price);
      const livePrice = priceMap[symbol];

      console.log(
        "CHECKING:",
        symbol,
        "Order:",
        orderPrice,
        "Live:",
        livePrice
      );

      // Skip if symbol not found in Binance prices
      if (livePrice === undefined) {
        results.push({
          orderId: order._id,
          status: "ignored",
          reason: "Symbol not available in Binance",
        });
        continue;
      }

      if (isNaN(orderPrice)) {
        results.push({
          orderId: order._id,
          status: "failed",
          reason: "Invalid order price",
        });
        continue;
      }

      // ---------------------------------------------------
      // AUTO-EXECUTION FOR LIMIT + STOP-LIMIT
      // ---------------------------------------------------
      let executeOrder = false;

      if (order.type === "limit" || order.type === "stop-limit") {
        if (order.side === "buy" && livePrice <= orderPrice) {
          executeOrder = true;
        }

        if (order.side === "sell" && livePrice >= orderPrice) {
          executeOrder = true;
        }
      }

      // Price condition not met
      if (!executeOrder) {
        results.push({
          orderId: order._id,
          status: "waiting",
          reason: "Price condition not met",
          orderPrice,
          livePrice,
        });
        continue;
      }

      // ---------------------------------------------------
      // 4) FETCH USER
      // ---------------------------------------------------
      const user = await userModel.findById(order.userId);
      if (!user) {
        results.push({
          orderId: order._id,
          status: "failed",
          reason: "User not found",
        });
        continue;
      }

      // BALANCE CHECK
      if (user.available < order.margin) {
        results.push({
          orderId: order._id,
          status: "failed",
          reason: "Insufficient balance",
        });
        continue;
      }

      // ---------------------------------------------------
      // 5) DEDUCT MARGIN
      // ---------------------------------------------------
      user.available -= order.margin;
      user.marginUsed += order.margin;
      await user.save();

      // ---------------------------------------------------
      // 6) UPDATE ORDER → FILLED
      // ---------------------------------------------------
     const or= await orderModel.findById(order._id);
       or.status="filled",
       await or.save()

      // ---------------------------------------------------
      // 7) CREATE POSITION
      // ---------------------------------------------------
      await positionModel.create({
        userId: order.userId,
        marginMode: order.marginMode,
        type: order.type,
        side: order.side,
        symbol: order.symbol,
        qty: order.qty,
        entryPrice: order.price,
        markPrice: livePrice,
        leverage: order.leverage,
        marginUsed: order.margin,
        margin: order.margin,
        liquidationPrice: order.liquidationPrice,
        unrealizedPnL: 0,
        realizedPnL: 0,
        lossAllowed: order.lossAllowed,
      });

      // results.push({
      //   orderId: order._id,
      //   status: "filled",
      //   filledAt: livePrice,
      // });
    }


    

     // ===================================================
    // 3) REAL-TIME PnL UPDATE + SL / TP AUTO CLOSE
    // ===================================================
    const positions = await positionModel.find({ status: "OPEN" });
    
    for (const pos of positions) {
      const livePrice = priceMap[pos.symbol];
      if (!livePrice) continue;

      // -------------------------------
      // PnL CALCULATION
      // -------------------------------
      let pnl = 0;

      if (pos.side === "buy") {
        pnl = (livePrice - pos.entryPrice) * pos.qty;
      } else {
        pnl = (pos.entryPrice - livePrice) * pos.qty;
      }

      //pnl *= pos.leverage;

      // Update mark price + unrealized PnL
      pos.markPrice = livePrice;
      pos.unrealizedPnL = pnl;

      let shouldClose = false;
      let closeReason = "";

  

      // -------------------------------
// STOP LOSS / LIQUIDATION
// -------------------------------
if (pos.liquidationPrice !== undefined && pos.liquidationPrice !== null) {
  if (pos.side === "buy" && livePrice <= pos.liquidationPrice) {
    shouldClose = true;
    closeReason = "LIQUIDATION";
  }

  if (pos.side === "sell" && livePrice >= pos.liquidationPrice) {
    shouldClose = true;
    closeReason = "LIQUIDATION";
  }
}

console.log(
  `[LIQUIDATION CHECK]`,
  pos.symbol,
  `Side: ${pos.side}`,
  `LP: ${pos.liquidationPrice}`,
  `Live: ${livePrice}`,
  `Close: ${shouldClose}`
);



      // -------------------------------
      // CLOSE POSITION
      // -------------------------------
      if (shouldClose) {
        const user = await userModel.findById(pos.userId);

        const finalBalance =
          pos.margin + pnl;
        user.available += finalBalance;
        user.marginUsed -= pos.margin;
        user.blance += pnl;
        user.eranProfit += pnl;

        await user.save();

        pos.status = "CLOSED";
        pos.realizedPnL = pnl;
        pos.unrealizedPnL = 0;
        pos.markPrice = livePrice;
       
      }

      await pos.save();
    }
 

     return res.status(200).json({
      success: true,
      message: "Auto engine executed successfully",
    });

  } catch (error) {
    console.error("AUTO EXECUTION ERROR:", error);
    return res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};



const getBanner=async(req,res)=>{
  try {
    const banners = await bannerModel.find().sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      banners,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

    
const clearOrder = async (req, res) => {
  try {
    const {currentPrice, orderId} = req.body;
    const userId = req.user.userId;

    // Validate required fields
    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "orderId and currentPrice are required",
      });
    }

    // 1️⃣ Find position
    const position = await positionModel.findById(orderId);
    if (!position) {
      return res.status(404).json({
        success: false,
        message: "Position not found",
      });
    }

    // 2️⃣ Ownership & status check
    if (position.userId.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (position.status !== "OPEN") {
      return res.status(400).json({
        success: false,
        message: "Position already closed",
      });
    }

   
    // 3️⃣ Find user wallet
    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    
    const entryPrice = Number(position.entryPrice);
    const exitPrice = Number(currentPrice);
    const qty = Number(position.qty);


    

    // 4️⃣ PnL calculation
    let realizedPnL;
    if (position.side === "buy") {
      realizedPnL = (exitPrice - entryPrice) * qty;
    } else {
      realizedPnL = (entryPrice - exitPrice) * qty;
    }

    realizedPnL = Number(realizedPnL.toFixed(2));

    // 5️⃣ Wallet update
    user.available += position.margin;
    user.available += realizedPnL;
    user.marginUsed = Math.max(0, user.marginUsed - position.margin);
    user.blance += realizedPnL;
    user.eranProfit += realizedPnL;

    await user.save();

        // 6️⃣ Update position
    position.markPrice = exitPrice;
    position.realizedPnL = realizedPnL;
    position.unrealizedPnL = 0;
    position.status = "CLOSED";

    await position.save();

    
     return res.status(200).json({
      success: true,
      message: "Position closed successfully",
      data: {
        positionId: position._id,
        realizedPnL,
        balance: user.blance,
        available: user.available,
      },
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

//communities api 

const createPost = async (req, res) => {
  try {
    const { description, tags} = req.body;
   
    let obj={
       userId: req.user.userId,
      description,
      tags,
    } ;
    if(req.file){
     obj.image=req.file.filename;
    }
    

    const post = await communityModel.create(obj);

    res.status(201).json({ success: true, data: post });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


 const toggleLike = async (req, res) => {
  try {
    const { postId } = req.body;
    if(!postId){
      return res.send("postId is need")
    }
    const userId = req.user.userId;

    const existing = await likeModel.findOne({ postId, userId });

    if (existing) {
      existing.likeStatus = !existing.likeStatus;
      await existing.save();
      return res.json({ success: true, likeStatus: existing.likeStatus });
    }

    await likeModel.create({ postId, userId });
    res.json({ success: true, likeStatus: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


const addComment = async (req, res) => {
  try {
    const { postId, message } = req.body;
    if(!postId || !message){
      return res.send("postId and message  are need")
    }

    const comment = await commentModel.create({
      postId,
      userId: req.user.userId,
      message,
    });

    res.status(201).json({ success: true, data: comment });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


const sharePost = async (req, res) => {
  try {
    const { postId, link } = req.body;
      
    if(!postId){
      return res.send("postId and link  are need")
    }

    const share = await shareModel.create({
      postId,
      userId: req.user.userId,
      link,
      ip: req.ip,
    });

    res.status(201).json({ success: true, data: share });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};



 const latestCommunityList = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.body.userId);

    const posts = await communityModel.aggregate([
      {
        $match: { status: false }
      },
      //user details
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "users"
        }

      },
      {
        $unwind: {
          path: "$users",
          preserveNullAndEmptyArrays: true
        }
      },

      // LIKE COUNT
      {
        $lookup: {
          from: "likes",
          let: { postId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$postId", "$$postId"] },
                    { $eq: ["$likeStatus", true] }
                  ]
                }
              }
            }
          ],
          as: "likes"
        }
      },

      // COMMENT COUNT
      {
        $lookup: {
          from: "comments",
          localField: "_id",
          foreignField: "postId",
          as: "comments"
        }
      },

      // SHARE COUNT
      {
        $lookup: {
          from: "shares",
          localField: "_id",
          foreignField: "postId",
          as: "shares"
        }
      },

      // CHECK USER LIKE STATUS
      {
        $lookup: {
          from: "likes",
          let: { postId: "$_id", userId: userId },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$postId", "$$postId"] },
                    { $eq: ["$userId", "$$userId"] },
                    { $eq: ["$likeStatus", true] }
                  ]
                }
              }
            }
          ],
          as: "userLike"
        }
      },

      // FINAL SHAPE
      {
        $project: {
           uniqueName: "$users.uniqueName",
          name: { $ifNull: ["$users.name", "Unknown"] },
          user_image: { $ifNull: ["$users.user_image", null] },
          description: 1,
          image: 1,
          tags: 1,
          createdAt: 1,

          likesCount: { $size: "$likes" },
          commentsCount: { $size: "$comments" },
          sharesCount: { $size: "$shares" },

          isLiked: {
            $cond: [{ $gt: [{ $size: "$userLike" }, 0] }, true, false]
          }
        }
      },

      { $sort: { createdAt: -1 } }
    ]);

    res.status(200).json({
      success: true,
      data: posts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};



 const trendingPosts = async (req, res) => {
  try {
   const userId = new mongoose.Types.ObjectId(req.body.userId);

    const posts = await communityModel.aggregate([
      {
        $match: { status: false }
      },

      //user details
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "users"
        }

      },
      {
        $unwind: {
          path: "$users",
          preserveNullAndEmptyArrays: true
        }
      },

      // Likes
      {
        $lookup: {
          from: "likes",
          let: { postId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$postId", "$$postId"] },
                    { $eq: ["$likeStatus", true] }
                  ]
                }
              }
            }
          ],
          as: "likes"
        }
      },

      // Comments
      {
        $lookup: {
          from: "comments",
          localField: "_id",
          foreignField: "postId",
          as: "comments"
        }
      },

      // Shares
      {
        $lookup: {
          from: "shares",
          localField: "_id",
          foreignField: "postId",
          as: "shares"
        }
      },

      // User Like Status
      {
        $lookup: {
          from: "likes",
          let: { postId: "$_id", userId: userId },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$postId", "$$postId"] },
                    { $eq: ["$userId", "$$userId"] },
                    { $eq: ["$likeStatus", true] }
                  ]
                }
              }
            }
          ],
          as: "userLike"
        }
      },

      // Calculate Score
      {
        $addFields: {
          likesCount: { $size: "$likes" },
          commentsCount: { $size: "$comments" },
          sharesCount: { $size: "$shares" },
          isLiked: {
            $cond: [{ $gt: [{ $size: "$userLike" }, 0] }, true, false]
          },
          score: {
            $add: [
              { $multiply: [{ $size: "$likes" }, 3] },
              { $multiply: [{ $size: "$comments" }, 2] },
              { $multiply: [{ $size: "$shares" }, 5] }
            ]
          }
        }
      },

      {
        $project: {
           uniqueName: "$users.uniqueName",
          name: { $ifNull: ["$users.name", "Unknown"] },
          user_image: { $ifNull: ["$users.user_image", null] },
          description: 1,
          image: 1,
          tags: 1,
          createdAt: 1,
          likesCount: 1,
          commentsCount: 1,
          sharesCount: 1,
          isLiked: 1,
          score: 1
        }
      },

      { $sort: { score: -1, createdAt: -1 } },
      { $limit: 100 }
    ]);

    res.status(200).json({
      success: true,
      data: posts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


 const commentListByPost = async (req, res) => {
  try {
    const { postId } = req.body;
    if(!postId){
     return res.send("postId is need")
    }

    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid postId"
      });
    }

    // Pagination
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const [comments, total] = await Promise.all([
      commentModel.find({ postId })
        .populate("userId", "name uniqueName user_image")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      commentModel.countDocuments({ postId })
    ]);

    const formatted = comments.map(c => ({
      _id: c._id,
      message: c.message,
      createdAt: c.createdAt,
      user: c.userId
    }));

    res.status(200).json({
      success: true,
      total,
      page,
      data: formatted
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


const getNotice = async (req, res) => {
  try {
    const data = await noticeBoardModel
      .find()
      .sort({ createdAt: -1 });

    return res.status(200).json({
      result: true,
      message: "Announcements fetched successfully",
      data,
    });
  } catch (err) {
    return res.status(500).json({
      result: false,
      message: err.message,
    });
  }
};


const getAllAnnouncements = async (req, res) => {
  try {
    const data = await announcementModel
      .find()
      .sort({ createdAt: -1 });

    return res.status(200).json({
      result: true,
      message: "Announcements fetched successfully",
      data,
    });
  } catch (err) {
    return res.status(500).json({
      result: false,
      message: err.message,
    });
  }
};


const getAllNews = async (req, res) => {
  try {
    const data = await newsModel.find().sort({ createdAt: -1 });

    return res.status(200).json({
      result: true,
      message: "News fetched successfully",
      data,
    });
  } catch (err) {
    return res.status(500).json({
      result: false,
      message: err.message,
    });
  }
};

//bugs ranking users list api
const bugsRankingUsers = async (req, res) => {
  try {
    const users = await userModel
      .find({ bugs: { $gt: 0 } })          // only users with BUGS
      .select("uniqueName user_image name country bugs")     // safe fields only
      .sort({ bugs: -1 })                 // highest first
      .limit(3)
      .lean();

    if (users.length === 0) {
      return res.status(404).json({
        result: false,
        msg: "No ranking data found",
        data: []
      });
    }

    // Add ranking number
    const rankedUsers = users.map((user, index) => ({
      rank: index + 1,
      ...user
    }));

    res.status(200).json({
      result: true,
      msg: "Bugs ranking fetched successfully",
      data: rankedUsers
    });

  } catch (err) {
    res.status(500).json({
      result: false,
      msg: "Server error",
      error: err.message
    });
  }
};


//bugs ranking users list api
const profitRankingUsers = async (req, res) => {
  try {
    const users = await userModel
      .find({eranProfit: { $gt: 0 } })          // only users with BUGS
      .select("uniqueName user_image name country blance")     // safe fields only
      .sort({eranProfit: -1 })                 // highest first
      .limit(3)
      .lean();

    if (users.length === 0) {
      return res.status(404).json({
        result: false,
        msg: "No ranking data found",
        data: []
      });
    }

    // Add ranking number
    const rankedUsers = users.map((user, index) => ({
      rank: index + 1,
      ...user
    }));

    res.status(200).json({
      result: true,
      msg: "Profit ranking fetched successfully",
      data: rankedUsers
    });

  } catch (err) {
    res.status(500).json({
      result: false,
      msg: "Server error",
      error: err.message
    });
  }
};

// ==================== KAKAO LOGIN API ====================
const kakaoLogin = async (req, res) => {
  try {
    const { accessToken } = req.body;

    if (!accessToken) {
      return res.status(400).json({
        result: "false",
        msg: "Kakao access token missing",
      });
    }

    // ================== GET USER INFO FROM KAKAO ==================
    const kakaoRes = await axios.get(
      "https://kapi.kakao.com/v2/user/me",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/x-www-form-urlencoded;charset=utf-8",
        },
      }
    );

    const kakaoData = kakaoRes.data;

    const kakaoId = kakaoData.id;
    const email = kakaoData.kakao_account?.email || null;
    const name =
      kakaoData.kakao_account?.profile?.nickname || "Kakao User";
    const picture =
      kakaoData.kakao_account?.profile?.profile_image_url || "";

    if (!kakaoId) {
      return res.status(401).json({
        result: "false",
        msg: "Invalid Kakao token",
      });
    }

    // ================== CHECK USER EXISTS ==================
    let user = null;

    if (email) {
      user = await userModel.findOne({ email });
    }

    if (!user) {
      user = await userModel.create({
        name,
        email,
        user_image: picture,
        userType: "kakao",
        smartId: kakaoId,
      });
    }

    // ================== CREATE JWT ==================
    const jwtToken = jwt.sign(
      {
        userId: user._id,
        email: user.email,
      },
      process.env.SECURITY_KEY,
      { expiresIn: "730d" }
    );

    return res.status(200).json({
      result: "true",
      msg: "Kakao login successful",
      token: jwtToken,
      user,
    });

  } catch (error) {
    console.error("Kakao Login Error:", error.response?.data || error.message);

    return res.status(500).json({
      result: "false",
      msg: "Kakao login failed",
      error: error.message,
    });
  }
};

// ==================== NAVER LOGIN API ====================
const naverLogin = async (req, res) => {
  try {
    const { accessToken } = req.body;

    if (!accessToken) {
      return res.status(400).json({
        result: "false",
        msg: "Naver access token missing",
      });
    }

    // ================== GET USER INFO FROM NAVER ==================
    const naverRes = await axios.get(
      "https://openapi.naver.com/v1/nid/me",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (naverRes.data.resultcode !== "00") {
      return res.status(401).json({
        result: "false",
        msg: "Invalid Naver token",
      });
    }

    const naverData = naverRes.data.response;

    const naverId = naverData.id;
    const email = naverData.email || null;
    const name = naverData.name || naverData.nickname || "Naver User";
    const picture = naverData.profile_image || "";

    if (!naverId) {
      return res.status(401).json({
        result: "false",
        msg: "Naver user ID missing",
      });
    }

    // ================== CHECK USER EXISTS ==================
    let user = null;

    if (email) {
      user = await userModel.findOne({ email });
    }

    if (!user) {
      user = await userModel.create({
        name,
        email,
        user_image: picture,
        userType: "naver",
        smartId: naverId,
      });
    }

    // ================== CREATE JWT ==================
    const jwtToken = jwt.sign(
      {
        userId: user._id,
        email: user.email,
      },
      process.env.SECURITY_KEY,
      { expiresIn: "730d" }
    );

    return res.status(200).json({
      result: "true",
      msg: "Naver login successful",
      token: jwtToken,
      user,
    });

  } catch (error) {
    console.error("Naver Login Error:", error.response?.data || error.message);

    return res.status(500).json({
      result: "false",
      msg: "Naver login failed",
      error: error.message,
    });
  }
};


// ==================== KAKAO WEBHOOK ====================
const kakaoWebhook = async (req, res) => {
  try {
    console.log("Kakao Webhook Hit");
    console.log(req.body); // future use
 
    // Kakao expects 200 OK
    return res.status(200).json({ success: true });
  } catch (error) {
    return res.sendStatus(200); // still OK
  }
};
 

//========================leaderboard api========================
const getLeaderboard = async (req, res) => {
  try {
    const { type} = req.body;
    if(!type){
      return res.send("type is required")
    }

    let dateFilter = {};
    if (type === "monthly") {
      const start = new Date();
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      dateFilter = { createdAt: { $gte: start } };
    }

    const leaderboard = await positionModel.aggregate([
      {
        $match: {
          status: "CLOSED",
          ...dateFilter
        }
      },
      {
        $group: {
          _id: "$userId",
          totalPnL: { $sum: "$realizedPnL" },
          totalTrades: { $sum: 1 },
          wins: {
            $sum: {
              $cond: [{ $gt: ["$realizedPnL", 0] }, 1, 0]
            }
          }
        }
      },
     
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user"
        }
      },
      { $unwind: "$user" },
      {
        $addFields: {
          winRate: {
            $cond: [
              { $eq: ["$totalTrades", 0] },
              0,
              { $multiply: [{ $divide: ["$wins", "$totalTrades"] }, 100] }
            ]
          },
          yield: {
            $multiply: [
              { $divide: ["$totalPnL",100000] },
              100
            ]
          }
        }
      },
      {
        $project: {
          _id: 0,
          userId: "$_id",
          username: "$user.username",
          avatar: "$user.avatar",
          pnl: "$totalPnL",
          yield: { $round: ["$yield", 2] },
          winRate: { $round: ["$winRate", 2] },
          transactions: "$totalTrades"
        }
      },
      {
        $sort:
          sort === "yield"
            ? { yield: -1 }
            : sort === "winrate"
            ? { winRate: -1 }
            : { pnl: -1 }
      }
    ]);

    // Add ranking
    const ranked = leaderboard.map((item, index) => ({
      rank: index + 1,
      ...item
    }));

    res.json({ success: true, leaderboard: ranked });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


const pAndL_history = async (req, res) => {
  try {
    const userId = req.user.userId;

    // 📅 Date range: last 1 month
    const endDate = new Date(); // now
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - 1);

    const orders = await positionModel
      .find({
        userId,
        status: "CLOSED",
        createdAt: {
          $gte: startDate,
          $lte: endDate,
        },
      })
      .select("symbol side qty entryPrice markPrice realizedPnL updatedAt")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};


const getMonthlyLeaderboard = async (req, res) => {
  try {
    const { sort = "pnl" } = req.query;

    // Get current month range (UTC safe)
    const startOfMonth = new Date();
    startOfMonth.setUTCDate(1);
    startOfMonth.setUTCHours(0, 0, 0, 0);

    const endOfMonth = new Date();
    endOfMonth.setUTCMonth(endOfMonth.getUTCMonth() + 1, 0);
    endOfMonth.setUTCHours(23, 59, 59, 999);

    const sortStage =
      sort === "return"
        ? { monthlyReturn: -1 }
        : { monthlyProfit: -1 };

    const leaderboard = await positionModel.aggregate([
      // Only closed trades of current month
      {
        $match: {
          status: "CLOSED",
          createdAt: {
            $gte: startOfMonth,
            $lte: endOfMonth
          }
        }
      },

      // Group per user
      {
        $group: {
          _id: "$userId",
          monthlyProfit: { $sum: "$realizedPnL" },
          totalCapital: { $sum: "$margin" },
          totalTrades: { $sum: 1 },
          winningTrades: {
            $sum: {
              $cond: [{ $gt: ["$realizedPnL", 0] }, 1, 0]
            }
          }
        }
      },

      // Calculate return %
      {
        $addFields: {
          monthlyReturn: {
            $cond: [
              { $gt: ["$totalCapital", 0] },
              {
                $multiply: [
                  { $divide: ["$monthlyProfit", "$totalCapital"] },
                  100
                ]
              },
              0
            ]
          },
          winRate: {
            $multiply: [
              { $divide: ["$winningTrades", "$totalTrades"] },
              100
            ]
          }
        }
      },

      // Join user info
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user"
        }
      },
      { $unwind: "$user" },

      // Sort
      { $sort: sortStage },

      // Rank users
      {
        $setWindowFields: {
          sortBy: sortStage,
          output: {
            rank: { $rank: {} }
          }
        }
      },

      // Response format (UI friendly)
      {
        $project: {
          _id: 0,
          rank: 1,
          userId: "$_id",
          traderName: "$user.name",
          avatar: "$user.user_image",
          uniqueName: "$user.uniqueName",
          monthlyProfit: { $round: ["$monthlyProfit", 2] },
          monthlyReturn: { $round: ["$monthlyReturn", 2] },
          winRate: { $round: ["$winRate", 0] },
          totalTrades: 1
        }
      }
    ]);

    res.status(200).json({
      success: true,
      month: startOfMonth.toISOString().slice(0, 7),
      leaderboard
    });

  } catch (error) {
    console.error("Monthly Leaderboard Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};



const getNoticeDetails = async (req, res) => {
  try {
    const {id}=req.body;
    if(!id){
      return res.send("id is need")
    }
    const data = await noticeBoardModel
      .findById(id);
    return res.status(200).json({
      result: true,
      message: "Announcements fetched successfully",
      data,
    });
  } catch (err) {
    return res.status(500).json({
      result: false,
      message: err.message,
    });
  }
};

//add noticeboard
const addNotice=async(req,res)=>{
  try{
    const {message}=req.body;
    if(!message ){
      return res.send("message is required")
    }
    const data=await noticeBoardModel.create(req.body);
    return res.status(200).json({
      result:true,
      message:"Data inserted successfully",
      data:data
    })
  }catch(err){
    return res.status(400).json({
      result:false,
      message:err.message
    })
  }

}


const getAllAnnouncementsDetails = async (req, res) => {
  try {
    const {id}=req.body;
    if(!id){
      return res.send("id is need")
    }
    const data = await announcementModel
      .findById(id);

    return res.status(200).json({
      result: true,
      message: "Announcements fetched successfully",
      data,
    });
  } catch (err) {
    return res.status(500).json({
      result: false,
      message: err.message,
    });
  }
};


const getAllNewsDetails = async (req, res) => {
  try {
    const {id}=req.body;
    if(!id){
      return res.send("id is need")
    }
    const data = await newsModel.findById(id);

    return res.status(200).json({
      result: true,
      message: "News fetched successfully",
      data,
    });
  } catch (err) {
    return res.status(500).json({
      result: false,
      message: err.message,
    });
  }
};



const cryptoPriceOveriew =async (req, res) => {
  const limit = Number(req.query.limit) || 100;

  const response = await axios.get(
    "https://api.binance.com/api/v3/ticker/24hr"
  );

  const data = response.data.map(item => ({
    symbol: item.symbol,
    price: Number(item.lastPrice),
    change_24h: Number(item.priceChangePercent),
    volume_24h: Number(item.quoteVolume)
  }));

  res.json({
    top_volume: [...data].sort((a,b)=>b.volume_24h-a.volume_24h).slice(0,limit),
    trending: [...data].sort((a,b)=>b.change_24h-a.change_24h)//.slice(0,limit),
  });
};




module.exports = {
  User_SignUp,
  User_Login,
  getUser_Profile,
  Update_Password,
  Update_User,
  Forgot_Password,
  Reset_Password,
  Privacy_Policy,
  Terms_Condition,
  About_Us,
  contactUs,
  updateUserStatus,
  orderbook,
  trades,
 createOrder,
 getUserOrders,
 updateOrderStatus,
 getSelectedCoins,
 getMessages,
 refillBalance,
 getTransactionHistory,
 cancelOrder,
 filterOrderList,
 autoExecuteOrders,
 getBanner, 
 clearOrder,
 createPost,
 toggleLike,
 addComment,
 sharePost,
 latestCommunityList,
 trendingPosts,
 commentListByPost, 
 getNotice,
 getAllAnnouncements, 
 getAllNews,
 bugsRankingUsers,
 profitRankingUsers,
 kakaoLogin,
 naverLogin,
 kakaoWebhook,
 getLeaderboard,
 pAndL_history,
 getMonthlyLeaderboard,
 getNoticeDetails,
 addNotice,
 getAllAnnouncementsDetails,
 getAllNewsDetails,
 cryptoPriceOveriew,
 Verify_Otp,
 

}

