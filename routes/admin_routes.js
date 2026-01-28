const express = require('express');
const router = express();
const adminControllers = require('../controllers/admin_controllers');
const auth = require('../middleware/admin_auth');
const upload=require("../middleware/uploadFile");
const adminAuth = require('../middleware/website_auth');   


router.post('/login',adminControllers.adminLogin);
router.get('/user_list',adminAuth,adminControllers.user_list);
router.post('/userDetails',adminAuth,adminControllers.userDetails);

router.get('/privacy_policy',adminAuth,adminControllers.privacy_policy);
router.post('/createOrUpdate_PrivacyPolicy',adminAuth,adminControllers.createOrUpdate_PrivacyPolicy);
router.get('/contact_usList',adminAuth,adminControllers.contact_usList);
router.post('/createOrUpdate_ContactUs',adminAuth,adminControllers.createOrUpdate_ContactUs);
router.post('/createOrUpdate_TermsCondition',adminAuth,adminControllers.createOrUpdate_TermsCondition);
router.get('/getTermsCondition',adminAuth,adminControllers.getTermsCondition);
router.post('/addUpdateAboutUs',adminControllers.addUpdateAboutUs);
router.get('/addAboutUs',adminAuth,adminControllers.addAboutUs);

router.get('/getBanner',adminAuth,adminControllers.getBanner);
router.post('/createBanner',adminAuth,upload.single('imageUrl'),adminControllers.createBanner);
router.post('/updateBanner',adminAuth,upload.single('imageUrl'),adminControllers.updateBanner);
router.post('/getBannerById',adminControllers.getBannerById);
router.post('/deleteBanner',adminAuth,adminControllers.deleteBanner);


router.post('/addNews',adminAuth,adminControllers.addNews);
router.get('/getAllNews',adminAuth,adminControllers.getAllNews);
router.post('/getNewsById',adminAuth,adminControllers.getNewsById);
router.post('/updateNews',adminControllers.updateNews);
router.post('/deleteNews',adminAuth,adminControllers.deleteNews);
router.post('/addAnnouncement',adminAuth,adminControllers.addAnnouncement);
router.get('/getAllAnnouncements',adminAuth,adminControllers.getAllAnnouncements);
router.post('/getAnnouncementById',adminAuth,adminControllers.getAnnouncementById);
router.post('/updateAnnouncement',adminControllers.updateAnnouncement);
router.post('/deleteAnnouncement',adminAuth,adminControllers.deleteAnnouncement);
router.post('/addNotice',adminAuth,adminControllers.addNotice);
router.get('/getNotice',adminAuth,adminControllers.getNotice);
router.post('/getNoticeById',adminAuth,adminControllers.getNoticeById);
router.post('/updateNotice',adminControllers.updateNotice);
router.post('/deleteNotice',adminAuth,adminControllers.deleteNotice);
router.get('/dashboard_api',adminAuth,adminControllers.dashboard_api);
router.post('/getAdmin',adminControllers.getAdmin);


module.exports=router; 