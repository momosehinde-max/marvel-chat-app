
import { apiUrl } from './config.js';


function singin() {
 let inputa = document.querySelector('.name');

 let inputb = document.querySelector('.number');

 let inputc = document.querySelector('.pine');

 let name = inputa.value;
 let number = inputb.value;
 let pine = inputc.value;

 try{

 fetch(apiUrl('/register'),{
  method:'POST',
  headers :{
    'Content-Type' : 'application/json'
  },
  body:JSON.stringify({
    name,
    number,
    pine
  })
 }).then(marv => marv.json())
 .then(resp =>{
  const marve = resp.token;

 if(marve){
 localStorage.setItem('marv',marve);
 localStorage.setItem('myId', resp.id);
 document.location.href='./home.html'
 };

 });
} catch(error){
  console.error(error);
};

 inputa.value ='';
 inputb.value ='';
 inputc.value ='';

 
};
document.querySelector('.sing')
.addEventListener('click',()=>{
  singin();
})



function loginUser() {

 let inputb = document.querySelector('.nuamberb');

 let inputc = document.querySelector('.pineb');

 let number = inputb.value;
 let pine = inputc.value;

 try{

 fetch(apiUrl('/login'),{
  method:'POST',
  headers :{
    'Content-Type' : 'application/json'
  },
  body:JSON.stringify({
    number,
    pine
  })
 }).then(marv => marv.json())
 .then(resp =>{

  const marve = resp.token;

 if(marve){
localStorage.setItem('marv',marve);

localStorage.setItem('myId', resp.id);

 document.location.href='./home.html'
 };

 });
} catch(error){
  console.error(error);
};

 inputb.value ='';
 inputc.value ='';

 
};
document.querySelector('.singb')
.addEventListener('click',()=>{
  loginUser();
});

