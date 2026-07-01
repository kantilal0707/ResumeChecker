const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

router.get('/', (req,res)=>{
    const states =['disconnected', 'connected', 'connecting', 'disconnecting'];
    res.status(200).json({
        status: "OK",
        uptime: process.uptime(),
       db: states[mongoose.connection.readyState],
        timestamp: new Date().toISOString()
    
})
})

module.exports = router;