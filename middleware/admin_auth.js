const isLogin = async(req,res,next)=>{
	try{
        if(req.session.user_id){
           //res.redirect('/admin/index')
        }else{
        	res.redirect('/admin/login')
        }
        next();
	}catch(err){
		console.log(err.message)
	}
}

const isLogout = async(req,res,next)=>{
	try{
		if(req.session.user_id){
			req.redirect('/admin/index')
		}next()

	}catch(err){
		console.log(err.message)
	}
}

module.exports = {
	isLogin,
	isLogout
}