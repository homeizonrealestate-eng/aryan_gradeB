const mongoose = require('mongoose');

const BannerSchema = new mongoose.Schema(
  {
    imageUrl: {
      type: String,
      required: true,
	},
  });
  

const privacyPolicySchema = new mongoose.Schema({
	title:{
		type:String,
		required:false
	},
	description:{
		type:String,
		required:false
	},

});

const termsConditionSchema = new mongoose.Schema({
   title:{
		type:String,
		required:false
   },
   description:{
	   type:String,
	   required:false
   },
	
});


const contactUsSchema = new mongoose.Schema({
	name:{
		type:String,
		required:false
	},
	mobile_no:{
		type:String,
		required:false
	},
	whatsup_no:{
		type:String,
		required:false
	},
	email:{
		type:String,
		required:false
	},
	
});

const aboutUsSchema = new mongoose.Schema({
	title:{
		type:String,
		required:false
	},
	description:{
		type:String,
		required:false
	},
	
})



const newsSchema = new mongoose.Schema({
	title:{
		type:String,
		required:false
	},
	description:{
		type:String,
		required:false
	},

},{timestamps:true});


const announcementSchema = new mongoose.Schema({
	message:{
		type:String,
		required:true
	},
	
},{timestamps:true});


const noticeBoardSchema = new mongoose.Schema({
	message:{
		type:String,
		required:true
	},


},{timestamps:true});




const privacyPolicyModel= mongoose.model('privacy_policy',privacyPolicySchema);
const termsConditionModel =  mongoose.model('terms_condition',termsConditionSchema);
const contactUsModel = mongoose.model('contact_us',contactUsSchema)
const aboutUsModel = mongoose.model('about_us',aboutUsSchema);
const bannerModel  = mongoose.model("Banner", BannerSchema);
const newsModel = mongoose.model('news',newsSchema)
const announcementModel = mongoose.model('announcement',announcementSchema);
const noticeBoardModel  = mongoose.model("noticeBoard", noticeBoardSchema);

module.exports ={
	 privacyPolicyModel,
	 termsConditionModel,
	 contactUsModel,
	 aboutUsModel,
	 bannerModel,
	 newsModel,
	 announcementModel,
	 noticeBoardModel,
	}
