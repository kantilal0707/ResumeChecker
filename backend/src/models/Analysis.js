const mongoose = require('mongoose')
const issueSchema = new mongoose.Schema(
    {
        title:{type:String, require:true},
        severity:{type:String, enum:['low', 'medium', 'high'], default: 'medium'},
        explantion:String,
        fix:String
    },
    { _id: false}
);
const strengthSchema = new mongoose.Schema(
    {
        title:{type:String, require:true},
        evidence:String,
       
    },
    { _id: false}
);
const bulletRewriteSchema = new mongoose.Schema(
    {
        sections:[String],
        original:{type:String, require:true},
        rewritten:{type:String, require:true},
       rationale:{type:String},
    },
    { _id: true}
);
const scoreBreakdownSchema = new mongoose.Schema(
    {
       keywords:{type:Number, min:0, max:25},
       formatting:{type:Number, min:0, max:25},
       impact:{type:Number, min:0, max:25},
       clarity:{type:Number, min:0, max:25},
    },
    { _id: false}
);

const analysisSchema = new mongoose.Schema(
    {
       userId:{type:mongoose.Schema.Types.ObjectId, ref:'User', require:true},
       resumeId:{type:mongoose.Schema.Types.ObjectId, ref:'Resume', require:true, index:true},
      versionId:{type:mongoose.Schema.Types.ObjectId, ref:'ResumeVersion' , require:true, index:true},
      atsScore:{type:Number, min:0, max:100 , require:true},
      scoreBreakdown:scoreBreakdownSchema,
      issues:{ type:[issueSchema], default:[]},
      strengths:{ type:[strengthSchema], default:[]},
      bulletRewrites:{ type:[bulletRewriteSchema], default:[]},
      keywordsPresent:{type:[String], default:[]},
      keywordsMissing: {type:[String], default:[]},
      summary: { type:String, default:''},
      model: { type:String, require: true,},
      promptTokens: Number,
      responseTokens:Number,

     
    },
   {timestamps: true}
);

module.exports  = mongoose.model('Analysis', analysisSchema);