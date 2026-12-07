
const mongs = require('mongoose');

async function mong(){
  try{


    await mongs.connect('mongodb://localhost:27017/user');
      console.log('conected');

  } catch (error){
    console.log(error)
  }
};

module.exports = mong;