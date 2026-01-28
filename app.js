  require('dotenv').config(); 
  const express = require('express');
  const multer = require('multer');
  const ejs = require('ejs');
  const path = require('path');
  const logger = require('morgan');
  const cors = require('cors');
  const bodyParser = require('body-parser');
  const cookieParser = require('cookie-parser');
  const session = require('express-session');
  const { autoExecuteOrders } = require("./controllers/website_controllers");

  const app = express(); 


  app.set('views',path.join(__dirname,'views'));
  app.set('view engine', 'ejs');

  app.use(cors());
  app.use(logger('dev'));
  app.use(express.json());
  app.use(express.urlencoded({extended:false}));
  app.use(cookieParser());
  app.use(express.static(path.join(__dirname,'public')));
  app.use(session({secret:'my pet name is monkey',saveUninitialized:true, resave:true}));
  app.use('/uploads',express.static('uploads'))



const websiteRouter = require('./routes/website_routes');
const adminRouter = require('./routes/admin_routes');
 
app.use('/api/website',websiteRouter);
app.use('/api/admin',adminRouter);



// -------------------------------------------
// AUTO EXECUTION ENGINE (RUN EVERY 1 SEC)
// -------------------------------------------
setInterval(async () => {
  try {

    // SAFE empty req + res object
    const fakeReq = {};
    const fakeRes = {
      status: () => ({
        json: () => {}
      })
    };

    await autoExecuteOrders(fakeReq, fakeRes);

    // OPTIONAL: logging
    console.log("Auto engine executed:", new Date().toLocaleTimeString());

  } catch (error) {
    console.log("Auto Engine Error:", error.message);
  }
}, 1000);  // 1000ms = 1 second





  app.use(function(req,res,next){
      next.createError(404);
  })

  app.use(function(req,res,next){
  	// set locals, only providing error in development
    res.locals.message = err.message;
    res.locals.error = req.app.get('env') === 'development' ? err : {};
    if(res.status(err.status || 404)){
    	res.render('404')
    }else{
    	res.render('500')
    }
  })

  module.exports = app;
   