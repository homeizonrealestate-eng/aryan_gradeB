const express = require('express');
const router = express.Router();   // FIXED ✔
const websiteControllers = require('../controllers/website_controllers');
const auth = require('../middleware/website_auth');
const upload = require('../middleware/uploadFile.js');


// POST APIs
router.post('/signup', websiteControllers.User_SignUp);
router.post('/login', websiteControllers.User_Login);
router.get('/getUser_Profile', auth,websiteControllers.getUser_Profile);
router.post('/update_user',auth,upload.single('user_image') ,websiteControllers.Update_User);
router.post('/Update_Password', auth, websiteControllers.Update_Password);
router.post('/Forgot_Password',websiteControllers.Forgot_Password);
router.post('/Reset_Password', websiteControllers.Reset_Password);
router.get('/updateUserStatus',auth, websiteControllers.updateUserStatus);
router.get('/orderbook', websiteControllers.orderbook);
router.get('/trades', websiteControllers.trades);
router.post('/createOrder',auth, websiteControllers.createOrder);
router.get('/getUserOrders',auth, websiteControllers.getUserOrders);
router.post('/updateOrderStatus',websiteControllers.updateOrderStatus);
router.get('/getSelectedCoins', websiteControllers.getSelectedCoins);
router.post('/getMessages',auth, websiteControllers.getMessages);
router.get('/refillBalance',auth, websiteControllers.refillBalance);
router.get('/getTransactionHistory',auth, websiteControllers.getTransactionHistory);
router.post('/cancelOrder',auth, websiteControllers.cancelOrder); 
router.post('/filterOrderList',auth, websiteControllers.filterOrderList); 
router.get('/getBanner', websiteControllers.getBanner); 
router.post('/clearOrder',auth, websiteControllers.clearOrder); 
//community
router.post('/createPost',auth,upload.single('image'), websiteControllers.createPost);
router.post('/toggleLike',auth, websiteControllers.toggleLike);
router.post('/addComment',auth, websiteControllers.addComment);
router.post('/sharePost',auth, websiteControllers.sharePost); 
router.get('/latestCommunityList',auth, websiteControllers.latestCommunityList); 
router.get('/trendingPosts', websiteControllers.trendingPosts); 
router.post('/commentListByPost', websiteControllers.commentListByPost); 
router.get('/getNotice', websiteControllers.getNotice);
router.get('/getAllAnnouncements', websiteControllers.getAllAnnouncements);
router.get('/getAllNews', websiteControllers.getAllNews);
router.get('/bugsRankingUsers', websiteControllers.bugsRankingUsers);
router.get('/profitRankingUsers', websiteControllers.profitRankingUsers);
router.post('/kakaoLogin', websiteControllers.kakaoLogin);
router.post('/naverLogin', websiteControllers.naverLogin);
router.post('/kakaoWebhook', websiteControllers.kakaoWebhook);
router.get('/pAndL_history',auth,websiteControllers.pAndL_history);
router.get('/getMonthlyLeaderboard',websiteControllers.getMonthlyLeaderboard);


// GET APIs
router.get('/privacy_policy', websiteControllers.Privacy_Policy);
router.get('/terms_condition', websiteControllers.Terms_Condition);
router.get('/about_us', websiteControllers.About_Us);
router.get('/contactUs', websiteControllers.contactUs);
router.post('/getNoticeDetails', websiteControllers.getNoticeDetails);
router.post('/addNotice',auth, websiteControllers.addNotice);
router.post('/getAllAnnouncementsDetails', websiteControllers.getAllAnnouncementsDetails);
router.post('/getAllNewsDetails',auth, websiteControllers.getAllNewsDetails);
router.get('/cryptoPriceOveriew', websiteControllers.cryptoPriceOveriew);
router.post('/Verify_Otp', websiteControllers.Verify_Otp);


module.exports = router;
