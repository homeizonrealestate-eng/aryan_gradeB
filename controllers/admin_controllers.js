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

const {
	userModel,
  communityModel,
  positionModel
} = require('../models/user_models.js');

const jwt =require('jsonwebtoken');
const bcrypt=require("bcrypt");
const SECURITY_KEY=process.env.SECURITY_KEY;


const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        result: false,
        message: "Email and password are required",
      });
    }

    const data = await userModel.findOne({email, userType: "admin" });

    if (!data) {
      return res.status(400).json({
        result: false,
        message: "Admin not found or invalid credentials",
      });
    }

    const isMatchedPassword = await bcrypt.compare(password, data.password);
    if (!isMatchedPassword) {
      return res.status(400).json({
        result: false,
        message: "Incorrect email or password",
      });
    }

    const token = jwt.sign(
      { userId: data._id, email: data.email, role: data.userType },
      SECURITY_KEY,
      { expiresIn: "2h" }
    );

    return res.status(200).json({
      result: true,
      message: "Admin login successful",
      token,
      data,
    });

  } catch (error) {
    console.log(error.message);
    res.status(500).json({
      result: false,
      msg: error.message,
    });
  }
};



//========================banner function start===============
const createBanner = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "imageUrl is required" });
    }

    const banner = await bannerModel.create({ imageUrl:req.file.filename });

    return res.status(201).json({
      success: true,
      message: "Banner created",
      banner,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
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

const getBannerById = async (req, res) => {
  try {
    if(!req.body.id){
      return res.send("id is required")
    }
    const banner = await bannerModel.findById(req.body.id);

    if (!banner) {
      return res.status(404).json({ success: false, message: "Banner not found" });
    }

    return res.status(200).json({ success: true, banner });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const updateBanner = async (req, res) => {
  try {
    if(!req.body.id || !req.file){
      return res.send("id and imageUrl are  required")
    }
    const banner = await bannerModel.findByIdAndUpdate(
      req.body.id,
      { imageUrl: req.file.filename },
      { new: true }
    );

    if (!banner) {
      return res.status(404).json({ success: false, message: "Banner not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Banner updated",
      banner,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const deleteBanner = async (req, res) => {
  try {
     if(!req.body.id){
      return res.send("id is required")
    }
    const banner = await bannerModel.findByIdAndDelete(req.body.id);

    if (!banner) {
      return res.status(404).json({ success: false, message: "Banner not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Banner deleted",
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};


//=============================end banner function===============

//create user list page
const user_list = async(req,res)=>{
	try{
		const data = await userModel.find({}).sort({'createdAt':-1});
		res.status(200).json({
			result:true,
			message:"User list data got successfully",
			data:data
		})

	}catch(err){
		res.status(500).json({
			result:'false',
			msg:err.message
		})

	}
	
}


// Update user status (toggle active/inactive)
const userDetails = async (req, res) => {
  try {
    const { user_id } = req.body;

    // Check if user exists
    const user = await userModel.findById(user_id);
    if (!user) {
      return res.status(404).json({
        result: false,
        msg: "User not found",
      });
    }


    return res.status(200).json({
      result: true,
      msg: `User Detail successfully`,
      data: user,
    });

  } catch (error) {
    console.log(error.message);
    res.status(500).json({
      result: 'false',
      msg:error.message,
    });
  }
};


// Update user status (toggle active/inactive)
const update_user_status = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if user exists
    const user = await userModel.findById(id);
    if (!user) {
      return res.status(404).json({
        result: false,
        msg: "User not found",
      });
    }

    // Toggle status
    const newStatus = !user.user_status;

    const updatedUser = await userModel.findByIdAndUpdate(
      id,
      { $set: { user_status: newStatus } },
      { new: true }
    );

    return res.status(200).json({
      result: true,
      msg: `User status updated successfully`,
      data: updatedUser,
    });

  } catch (error) {
    console.log(error.message);
    res.status(500).json({
      result: 'false',
      msg: 'Internal Server Error',
    });
  }
};


// Create or Update Contact Us
const createOrUpdate_ContactUs = async (req, res) => {
  try {
    const { mobile_no, email, whatsup_no, name } = req.body;

    // Check if contact record already exists
    const existsData = await contactUsModel.findOne({});

    if (existsData) {
      // UPDATE record
      const updatedData = await contactUsModel.findByIdAndUpdate(
        existsData._id,
        {
          $set: {
             mobile_no,
			  email, 
			  whatsup_no,
			  name 
          }
        },
        { new: true }
      );

      return res.status(200).json({
        result: true,
        msg: "Contact Us updated successfully",
        data: updatedData
      });
    }

    // CREATE new record
    const newContact = await contactUsModel.create({
             mobile_no,
			  email, 
			  whatsup_no,
			  name 
    
    });

    return res.status(201).json({
      result: true,
      msg: "Contact Us created successfully",
      data: newContact
    });

  } catch (error) {
    console.log(error.message);
    return res.status(500).json({
      result: false,
      msg: "Internal Server Error",
      error: error.message
    });
  }
};


//create contact us page
const contact_usList = async (req,res)=>{
	try{
		const data = await contactUsModel.findOne({});
		res.status(200).json({result:true,message:"Data got successfully",data:data})
	}catch(error){
		
		res.status(500).json({
			result:'false',
			msg:error.message
		})
	}
}


//create privacy policy list api
const privacy_policy = async(req,res)=>{
	try{
		const data = await privacyPolicyModel.find({});
			res.status(200).json({result:true,message:"Data got successfully",data:data})
	}catch(err){
		res.status(500).json({
			result:'false',
			msg:err.message
		})

	}
	
}

// Create or Update Privacy Policy
const createOrUpdate_PrivacyPolicy = async (req, res) => {
  try {
    const { title, description } = req.body;

    // Check if Privacy Policy already exists
    const existing = await privacyPolicyModel.findOne({});

    if (existing) {
      // Update existing policy
      const updated = await privacyPolicyModel.findByIdAndUpdate(
        existing._id,
        { $set: { title, description } },
        { new: true }
      );

      return res.status(200).json({
        result: true,
        msg: "Privacy Policy updated successfully",
        data: updated
      });
    }

    // Create new policy
    const newPolicy = await privacyPolicyModel.create({ title, description });

    return res.status(201).json({
      result: true,
      msg: "Privacy Policy created successfully",
      data: newPolicy
    });

  } catch (error) {
    console.log(error.message);
    res.status(500).json({
      result: false,
      msg: "Internal Server Error",
      error: error.message
    });
  }
};

                                                                                 
 const getTermsCondition = async (req, res) => {
  try {
    const data = await termsConditionModel.findOne({});
    return res.status(200).json({
      result: true,
      data
    });

  } catch (error) {
    return res.status(500).json({
      result: false,
      msg: "Internal Server Error",
      error: error.message
    });
  }
};

// Create or Update Terms & Conditions
const createOrUpdate_TermsCondition = async (req, res) => {
  try {
    const { title, description } = req.body;

    // Check if Terms & Conditions already exists
    const existing = await termsConditionModel.findOne({});

    if (existing) {
      // Update existing terms
      const updated = await termsConditionModel.findByIdAndUpdate(
        existing._id,
        {
          $set: {
            title,
            description
          }
        },
        { new: true }
      );

      return res.status(200).json({
        result: true,
        msg: "Terms & Conditions updated successfully",
        data: updated
      });
    }

    // Create new Terms & Conditions
    const newTerms = await termsConditionModel.create({
      title,
      description,
    });

    return res.status(201).json({
      result: true,
      msg: "Terms & Conditions created successfully",
      data: newTerms
    });

  } catch (error) {
    console.log(error.message);
    return res.status(500).json({
      result: false,
      msg: "Internal Server Error",
      error: error.message
    });
  }
};


const addUpdateAboutUs = async (req, res) => {
    try {
        const { title, description } = req.body;

        // Check if About Us already exists
        let about = await aboutUsModel.findOne({});

        if (about) {
            // Update existing data
            about.title = title;
            about.description = description;

            await about.save();

            return res.status(200).json({
                result: true,
                msg: "About Us updated successfully",
                data: about
            });
        } else {
            // Create new document
            const newAbout = new aboutUsModel({
                title,
                description
            });

            await newAbout.save();

            return res.status(200).json({
                result: true,
                msg: "About Us created successfully",
                data: newAbout
            });
        }

    } catch (error) {
        console.log(error);
        res.status(500).json({
            result: false,
            msg: "Internal Server Error"
        });
    }
};


// Add About Us
const addAboutUs = async (req, res) => {
    try {
        // Check if already exists (optional)
        const existing = await aboutUsModel.findOne({});
        res.status(200).json({
            result: true,
            msg: "About Us list got successfully",
            data: existing
        });

    } catch (error) {
        console.log(error);
        res.status(500).json({
            result: false,
            msg: "Internal Server Error"
        });
    }
};



//add news
const addNews=async(req,res)=>{
  try{
    const {title,description}=req.body;
    if(!title || !description){
      return res.send("title,description are required")
    }
    const data=await newsModel.create(req.body);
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

const getNewsById = async (req, res) => {
  try {
    const { id } = req.body;

    const data = await newsModel.findById(id);
    if (!data) {
      return res.status(404).json({
        result: false,
        message: "News not found",
      });
    }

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

const updateNews = async (req, res) => {
  try {
    const { id } = req.body;
    const { title, description } = req.body;

    const data = await newsModel.findByIdAndUpdate(
      id,
      { title, description },
      { new: true, runValidators: true }
    );

    if (!data) {
      return res.status(404).json({
        result: false,
        message: "News not found",
      });
    }

    return res.status(200).json({
      result: true,
      message: "News updated successfully",
      data,
    });
  } catch (err) {
    return res.status(500).json({
      result: false,
      message: err.message,
    });
  }
};

const deleteNews = async (req, res) => {
  try {
    const { id } = req.body;

    const data = await newsModel.findByIdAndDelete(id);
    if (!data) {
      return res.status(404).json({
        result: false,
        message: "News not found",
      });
    }

    return res.status(200).json({
      result: true,
      message: "News deleted successfully",
    });
  } catch (err) {
    return res.status(500).json({
      result: false,
      message: err.message,
    });
  }
};


//add announcement
const addAnnouncement=async(req,res)=>{
  try{
    const {message}=req.body;
    if(!message ){
      return res.send("message is required")
    }
    const data=await announcementModel.create(req.body);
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

const getAnnouncementById = async (req, res) => {
  try {
    const { id } = req.body;

    const data = await announcementModel.findById(id);
    if (!data) {
      return res.status(404).json({
        result: false,
        message: "Announcement not found",
      });
    }

    return res.status(200).json({
      result: true,
      message: "Announcement fetched successfully",
      data,
    });
  } catch (err) {
    return res.status(500).json({
      result: false,
      message: err.message,
    });
  }
};

const updateAnnouncement = async (req, res) => {
  try {
    const { id } = req.body;
    const { message } = req.body;

    const data = await announcementModel.findByIdAndUpdate(
      id,
      { message },
      { new: true, runValidators: true }
    );

    if (!data) {
      return res.status(404).json({
        result: false,
        message: "Announcement not found",
      });
    }

    return res.status(200).json({
      result: true,
      message: "Announcement updated successfully",
      data,
    });
  } catch (err) {
    return res.status(500).json({
      result: false,
      message: err.message,
    });
  }
};

const deleteAnnouncement = async (req, res) => {
  try {
    const { id } = req.body;

    const data = await announcementModel.findByIdAndDelete(id);
    if (!data) {
      return res.status(404).json({
        result: false,
        message: "Announcement not found",
      });
    }

    return res.status(200).json({
      result: true,
      message: "Announcement deleted successfully",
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

const getNoticeById = async (req, res) => {
  try {
    const { id } = req.body;

    const data = await noticeBoardModel.findById(id);
    if (!data) {
      return res.status(404).json({
        result: false,
        message: "Announcement not found",
      });
    }

    return res.status(200).json({
      result: true,
      message: "Announcement fetched successfully",
      data,
    });
  } catch (err) {
    return res.status(500).json({
      result: false,
      message: err.message,
    });
  }
};

const updateNotice = async (req, res) => {
  try {
    const { id } = req.body;
    const { message } = req.body;

    const data = await noticeBoardModel.findByIdAndUpdate(
      id,
      { message },
      { new: true, runValidators: true }
    );

    if (!data) {
      return res.status(404).json({
        result: false,
        message: "Announcement not found",
      });
    }

    return res.status(200).json({
      result: true,
      message: "Announcement updated successfully",
      data,
    });
  } catch (err) {
    return res.status(500).json({
      result: false,
      message: err.message,
    });
  }
};

const deleteNotice = async (req, res) => {
  try {
    const { id } = req.body;

    const data = await noticeBoardModel.findByIdAndDelete(id);
    if (!data) {
      return res.status(404).json({
        result: false,
        message: "Announcement not found",
      });
    }

    return res.status(200).json({
      result: true,
      message: "Announcement deleted successfully",
    });
  } catch (err) {
    return res.status(500).json({
      result: false,
      message: err.message,
    });
  }
};


const dashboard_api = async (req, res) => {
  try {
    const userCount = await userModel.countDocuments({userType:"user"});
    const bannerCount = await bannerModel.countDocuments();
    const postCount = await communityModel.countDocuments();
    const newsCount = await newsModel.countDocuments();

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

    return res.status(200).json({
      result: true,
      message: "Dashboard data fetched successfully",
      data: {
        users: userCount,
        banners: bannerCount,
        posts: postCount,
        news: newsCount,
        month: startOfMonth.toISOString().slice(0, 7),
        leaderboard
      },
    });
  } catch (err) {
    return res.status(500).json({
      result: false,
      message: err.message,
    });
  }
};


const getAdmin = async (req, res) => {
  try {
    const {userId}=req.body;
    if(!userId){
      return res.send("userId is need")
    }
    const admin = await userModel.findById(userId);

    if (!admin) {
      return res.status(404).json({ success: false, message: "admin not found" });
    }

    return res.status(200).json({ success: true, admin });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};



module.exports = {
	adminLogin, 
  //banner
  createBanner,
  getBanner,
  getBannerById,
  updateBanner,
  deleteBanner,
	user_list,
	update_user_status,
	createOrUpdate_ContactUs,
	contact_usList,                                                                                      
	privacy_policy,
	createOrUpdate_PrivacyPolicy,
	getTermsCondition,
  createOrUpdate_TermsCondition,
	addUpdateAboutUs,
  addAboutUs,
   addNews,
   getAllNews,
   getNewsById,
   updateNews,
   deleteNews,
   addAnnouncement,
   getAllAnnouncements,
   getAnnouncementById,
   updateAnnouncement,
   deleteAnnouncement,
   addNotice,
   getNotice,
   getNoticeById,
   updateNotice,
   deleteNotice,
   userDetails,
   dashboard_api,
   getAdmin,

}