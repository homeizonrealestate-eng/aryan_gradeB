const mongoose = require('mongoose');


const mongooseSchema = new mongoose.Schema({
	
	name:{
		type:String,
		required:false 
	},
 uniqueName :{
  type: String,
  default: function() {
    // Generate a random number between 1000 and 9999
    const randomNumber = Math.floor(1000 + Math.random() * 9000);
    return `user${randomNumber}`;
  }
},

	email:{
		type:String,
		required:false
	},
	password:{
		type:String,
		required:false
	},
	gender:{
		type:String,
		required:false
	},
	address:{
		type:String,
		required:false
	},
	user_image:{
		type:String,
		required:false
	},
	user_status:{
		type:Boolean,
		default:true
	},
	active_status:{
		type:Boolean,
		default:true
	},
	userType:{
		type:String,
		default:"user"
	},
	blance:{
		type:Number,
		default:100000
	},
  value:{
		type:Number,
		default:100000
	},
  available: { type: Number, default: 100000 },   
  marginUsed: { type: Number, default: 0 },
  eranProfit: { type: Number, default: 0 },
  bugs:{
		type:Number,
		default:10
	},
  country:{
		type:String,
	},
  
	lastRefillAt: {
    type: Date,
    default: Date.now
},
smartId:{
	type:String,
},
resetOtp:{
  type:String,
},
otpExpiry:{
  type:Date,
},

},{timestamps:true});


const orderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: false, 
    },
 
    symbol: {
      type: String,
      default: "BTCUSDT",
    },
 
    type: {
      type: String,
      enum: ["limit", "market"],
      required: true,
    },
    marginMode: { type: String, enum: ["CROSS", "ISOLATED"],default:"CROSS" },
 
    side: {
      type: String,
      enum: ["buy", "sell"],
      required: true,
    },
     lossAllowed: {
      type: Number,
      default:0,
    },
 
    price: {
      type: Number,
      required: true,
    },
     leverage: { type: Number },     
     qty: { type: Number },        
     margin: { type: Number },       
     liquidationPrice: { type: Number },

    qty: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["open", "filled", "cancelled",],
      default: "filled",
    },
     

    time: {
      type: Number,
      default: () => Date.now(),
    },
  },
  { timestamps: true }
);
 

const positionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "user" },

  symbol: { type: String },        // BTCUSDT
  side: { type: String, enum: ["sell", "buy"] },
  
  type: {
      type: String,
      enum: ["limit", "market"],
      required: true,
    },

  lossAllowed: {
      type: Number,
      default:0,
  },

  marginMode: { type: String, enum: ["CROSS", "ISOLATED"] },
  leverage: { type: Number },      // 50x

  qty: { type: Number },           // 37.308
  entryPrice: { type: Number },    // market price
  markPrice: { type: Number },     // live price

  margin: { type: Number },        // used margin
  liquidationPrice: { type: Number },

  unrealizedPnL: { type: Number, default: 0 },
  realizedPnL: { type: Number, default: 0 },

  status: { type: String, enum: ["OPEN", "CLOSED", "LIQUIDATED"], default: "OPEN" }
}, { timestamps: true });



const messageSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: false,
    },
    message: {
      type: String,
      required: true,
    },
     username: {
      type: String,
      required: false,
    },
     avatar: {
      type: String,
      required: false,
    },

    room: {
      type: String,
      default: "GLOBAL_CHAT",
    },

    time: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);



const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },

    type: {
      type: String,
      enum: [     
        "order",      
        "realized_pnl",
        "refill",      
        "liquidation", 
          
      ],
      required: true,
    },

    symbol: {
      type: String,
      default: null,
    },

    side: {
      type: String,
      enum: ["buy", "sell", null],
      default: null,
    },

    amount: {
      type: Number,
      required: true, 
    },

    balanceBefore: {
      type: Number,
      required: true,
    },

    balanceAfter: {
      type: Number,
      required: true,
    },

    qty: {
      type: Number,
      default: null,
    },

    price: {
      type: Number,
      default: null,
    },

    pnl: {
      type: Number,
      default: 0, // profit/loss
    },

 
  },
  { timestamps: true }
);


const communitySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },

    description: {
      type: String,
    },

    tags: {
      type: String,
    },

    image: {
      type: String,
    },
    status: {
      type: Boolean,
      default:false
    },

  },
  { timestamps: true }
);


const likeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "community",
      required: true,
    },
    likeStatus: {
      type: Boolean,
      default:true
    },

  },
  { timestamps: true }
);



const commentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "community",
      required: true,
    },
    message: {
      type: String,
    },

  },
  { timestamps: true }
);



const shareSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "community",
      required: true,
    },
    link: {
      type: String,
    },
    ip: {
      type: String,
    },

  },
  { timestamps: true }
);





const userModel = mongoose.model('user',mongooseSchema)
const orderModel=mongoose.model("Order", orderSchema);
const messageModel= mongoose.model("Message", messageSchema);
const transactionModel = mongoose.model("transaction", transactionSchema);
const communityModel = mongoose.model("community", communitySchema);
const likeModel = mongoose.model("like", likeSchema);
const commentModel = mongoose.model("comment", commentSchema);
const shareModel = mongoose.model("share", shareSchema);
const positionModel =mongoose.model("position",positionSchema);



module.exports = {
	userModel,
	orderModel,
	messageModel,
  transactionModel,
  shareModel,
  commentModel,
  likeModel,
  communityModel,
  positionModel,
}

