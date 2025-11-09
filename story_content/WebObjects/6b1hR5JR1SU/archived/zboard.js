var ZBoard = ZBoard || {};
var mygame;
var mysave;
var xtm = null;
var zstepsound= null;


function showNumber(slnumber,sltext,caplow,caphigh)
{
var player = GetPlayer();
var number = player.GetVar(slnumber);

if (caplow !== undefined && number < caplow)
{
number = caplow;
player.SetVar(slnumber, number);
}

if (caphigh !== undefined && number > caphigh)
{
number = caphigh;
player.SetVar(slnumber, number);
}

var textversion = numberWithCommas(number)
;
player.SetVar(sltext,textversion);



function numberWithCommas(x) {
    return x.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

return textversion;
}


function finalVal(expression,allowedNumber)
{
var calc = new MathCalc();
var final = null;
var myplayer = mygame.findPlayer("Player Character");
var start = myplayer.getPos();
var returnVal = {};
var exp;
var error;

if (expression!=="" && expression!==undefined) 
{	

expr = calc.parse(expression,allowedNumber);


if (expr.error == undefined)
{
  final = Math.round(expr.eval());
  error = "";
}

if (Math.abs(final)>mygame.maxsteps)
{
	final = 0;
	error = "Too many steps. I'm staying where I am."

}	
returnVal.expression = expression;
returnVal.dice = expr.numberofdice;
returnVal.rel = final;
returnVal.abs = mygame.getAbsoluteStep(start,final);
returnVal.error = error;


}



return returnVal;
}

function createExpression(p1,n1,d1,p2,n2,d2,p3,n3,br)
{  var exp = "";
var mathdeck = ["+","-","*","/","^"];

switch (br)
{	
	case 0:
	exp = (p1!==0) && (n1!==0) ? p1*n1+mathdeck[d1] : ""; 
		   exp += (p2!==0) && (n2!==0) ? p2*n2+mathdeck[d2] : "";
		   exp += (p3!==0) && (n3!==0) ? p3*n3 : "";
	break;
	
	case -1:
	exp = (p1!==0) && (n1!==0) ? "("+p1*n1+mathdeck[d1] : "("; 
		   exp += (p2!==0) && (n2!==0) ? p2*n2+mathdeck[d2]+")" : ")";
		   exp += (p3!==0) && (n3!==0) ? p3*n3 : "";
	break;

	default:
    exp = (p1!==0) && (n1!==0) ? p1*n1+mathdeck[d1] : ""; 
		   exp += (p2!==0) && (n2!==0) ? "("+p2*n2+mathdeck[d2] : "(";
		   exp += (p3!==0) && (n3!==0) ? p3*n3+")" : ")";

	break;

} 
  if (exp=="()") exp = "";
   return exp;        
}

function findStar(dice1,dice2,dice3)
{
	var player = GetPlayer();
	var player = GetPlayer();
var allowed = [];
var tiles = [];	
var n1 = player.GetVar("Dice1Rolled");
var n1allowed = player.GetVar("Dice1Allowed");
var n2 = player.GetVar("Dice2Rolled");
var n2allowed = player.GetVar("Dice2Allowed");
var n3 = player.GetVar("Dice3Rolled");
var n3allowed = player.GetVar("Dice3Allowed");
allowed.push(n1);
allowed.push(n2);
allowed.push(n3);
var bestResult = 0;
var bestExpression = "";
var mathdeck = ["+","-","*","/","^"];
var calc = new MathCalc();
var p1 = 1;
var p2 = 1;
var p3 = 1;
var temp = [];
var myplayer = mygame.findPlayer("Player Character");
var start = myplayer.getPos();
var message = "";
var stars = mygame.getStars();
var relativeStars = stars.map(function (star) {
  return (star-start);
}) 


var exp = "";
var val;
for (br=-1; br<=1; br++)
{
for (d1 = 0; d1<mathdeck.length; d1++)
{
	for (d2 =0; d2<mathdeck.length; d2++)
	{
		for (p1=-1; p1<=1; p1++)
		{

			for (p2=-1; p2<=1; p2++)
		{
			
			for (p3=-1; p3<=1; p3++)
		{
		
		   exp = createExpression(p1,n1,d1,p2,n2,d2,p3,n3,br);
		   val = finalVal(exp,allowed);

		   
           if ((val.rel!==null && Math.abs(val.rel)<66) && (stars.includes(val.abs)))
           {
           	tiles.push(val);
          
           }

           exp = createExpression(p1,n1,d1,p3,n3,d2,p2,n2,br);
           val = finalVal(exp,allowed);

           
           
            if ((val.rel!==null && Math.abs(val.rel)<66) && (stars.includes(val.abs)))
           {
           	tiles.push(val);
      
           }
         
          
           exp = createExpression(p2,n2,d1,p1,n1,d2,p3,n3,br);
           val = finalVal(exp,allowed);

            if ((val.rel!==null && Math.abs(val.rel)<66) && (stars.includes(val.abs)))
           {
           	tiles.push(val);
        
           }
         
          
           exp = createExpression(p2,n2,d1,p3,n3,d2,p1,n1,br);
           val = finalVal(exp,allowed);

            if ((val.rel!==null && Math.abs(val.rel)<66) && (stars.includes(val.abs)))
           {
           	tiles.push(val);
           
           }
         
          
           exp = createExpression(p3,n3,d1,p1,n1,d2,p2,n2,br);
           val = finalVal(exp,allowed);

            if ((val.rel!==null && Math.abs(val.rel)<66) && (stars.includes(val.abs)))
           {
           	tiles.push(val);
           
           }
         
       
           exp = createExpression(p2,n2,d1,p3,n3,d2,p1,n1,br);
           val = finalVal(exp,allowed);

            if ((val.rel!==null && Math.abs(val.rel)<66) && (stars.includes(val.abs)))
           {
           	tiles.push(val);
           
           }
           

		}
		}

		}

displayDice(dice1,dice2,dice3);
}
	   
           






	}
}

tiles.sort((a,b) => (a.dice > b.dice) ? -1 : ((b.dice > a.dice) ? 1 : 0));
var newtiles = tiles.filter(function (tile) {
  var includeme=false;

  if (temp.includes(tile.abs))
  {

  }
  else
  {
  	includeme = true;
  	temp.push(tile.abs);
   }	
  return includeme;
}) 

var slplayer = GetPlayer();
if (newtiles.length>0)

{
	

if (newtiles.length>1)
{
message = "Other options: "+ newtiles[0].expression+"="+newtiles[0].rel;
message+= " or "+ newtiles[1].expression+"="+newtiles[1].rel+"."; 
}
else
{
message = "Another option: "+ newtiles[0].expression+"="+newtiles[0].rel+".";
}

slplayer.SetVar("Suggestions",message)
}
else
{
slplayer.SetVar("Suggestions","Oops, no other suggestions...");	
}
}

function simulateNow(expression,dice1,dice2,dice3)
{
var calc = new MathCalc();
var player = GetPlayer();
var allowedNumber = [];
var expr = null;

if (dice1)
{
	allowedNumber.push(dice1);
}
if (dice2)
{
	allowedNumber.push(dice2);
}
if (dice3)
{
	allowedNumber.push(dice3);
}



if (expression!=="" && expression!==undefined) 
{	
var expr = calc.parse(expression,allowedNumber);


if (expr.error == undefined)
{
  final = Math.round(expr.eval());
}




}
return final; 
}


function calculateNow()
{



var calc = new MathCalc();
var player = GetPlayer();
var n1 = player.GetVar("Dice1");
var n1allowed = player.GetVar("Dice1Allowed");
var n2 = player.GetVar("Dice2");
var n2allowed = player.GetVar("Dice2Allowed");
var n3 = player.GetVar("Dice3");
var n3allowed = player.GetVar("Dice3Allowed");
var expression = player.GetVar("CalcyNum");
var allowedNumber = [];
var final=0;
var expr = null;

if (n1allowed)
{
	allowedNumber.push(n1);
}
if (n2allowed)
{
	allowedNumber.push(n2);
}
if (n3allowed)
{
	allowedNumber.push(n3);
}



if (expression!=="" && expression!==undefined) 
{	
var expr = calc.parse(expression,allowedNumber);


if (expr.error == undefined)
{
  final = Math.round(expr.eval());
  player.SetVar("CalcyExpression",final);
  
  player.SetVar("CalcyError","");
  player.SetVar("DiceUsed",expr.numberofdice);
}
else
{
	player.SetVar("CalcyError",expr.error);
	player.SetVar("DiceUsed",0);
}

}
else
{
 	player.SetVar("CalcyError","Roll the dice!");
	player.SetVar("DiceUsed",0); 	
}

}



function displayDice(sldice1,sldice2,sldice3)
{

var player = GetPlayer(); 

if (player.GetVar(sldice1+"Allowed")>0)
{	
player.SetVar(sldice1,player.GetVar(sldice1+"Rolled"));
}

if (player.GetVar(sldice2+"Allowed")>0)
{	
player.SetVar(sldice2,player.GetVar(sldice2+"Rolled"));
}

if (player.GetVar(sldice3+"Allowed")>0)
{	
player.SetVar(sldice3,player.GetVar(sldice3+"Rolled"));
}

}

function diceRandom(sldice1,sldice2,sldice3)
{

var player = GetPlayer();

var dicerolled = Math.floor(Math.random() * 6) + 1;
if (player.GetVar(sldice1+"Allowed")>0)
{	
player.SetVar(sldice1+"Rolled",dicerolled);
}

dicerolled = Math.floor(Math.random() * 6) + 1;
if (player.GetVar(sldice2+"Allowed")>0)
{	
player.SetVar(sldice2+"Rolled",dicerolled);
}

var dicerolled = Math.floor(Math.random() * 6) + 1;
if (player.GetVar(sldice3+"Allowed")>0)
{	
player.SetVar(sldice3+"Rolled",dicerolled);
}

findStar(sldice1,sldice2,sldice3);


}

function diceRoll(sldice,sldiceid,final)
{

var dicerolls = Math.floor(Math.random() * 10) + 5;
var dice = Math.floor(Math.random() * 6) + 1;
var player = GetPlayer();
var diceid = player.GetVar(sldiceid);


for (var i=1; i<=dicerolls; i++)
{
	if ((diceid>0) && (i!==dicerolls))
{		
	setTimeout(function() {

		dice = Math.floor(Math.random() * 6) + 1; 
		player.SetVar(sldice,dice);
		setTimeout(function() {player.SetVar(sldice,player.GetVar(sldice+"Rolled"));}, (10-i)*100); 
		
	

	}, (10-i)*100);
	}
	
if (i==dicerolls)
		{
			setTimeout(function() {

			player.SetVar(sldice,player.GetVar(sldice+"Rolled"));
			
player.SetVar(final,player.GetVar(final)+1);
}, 1000);
			
		}
}


}

function moveCalcy()
{
	var player = GetPlayer();
	var returnstat ;
	var manysteps = player.GetVar("TooManySteps");
	if (player.GetVar("CalcyError")=="")
	{
	player.SetVar("CalcyError","Roll the dice!");	
	player.SetVar("Dice1",0);
	player.SetVar("Dice2",0);
	player.SetVar("Dice3",0);	
	player.SetVar("Dice1Rolled",0);
	player.SetVar("Dice2Rolled",0);
	player.SetVar("Dice3Rolled",0);
	returnstat = mygame.nudgePlayer("Player Character",player.GetVar("CalcyExpression"),100); 
	if (returnstat == 0)
	{

	
setTimeout(function() {mygame.showMessage(0,"Your move: "+player.GetVar("CalcyNum")+" = "+player.GetVar("CalcyExpression")+". "+player.GetVar("Suggestions"))


	;}, 2000);
   }
   else
   {
     mygame.showMessage(0,"Max steps I can take is "+mygame.maxsteps+"! Roll the dice again!" );
     if (manysteps==0) {player.SetVar("GRound",player.GetVar("GRound")+1); player.SetVar("TooManySteps",manysteps+1)}; 	
   }

  }
  else
  {
   mygame.showMessage(0,"Error: "+player.GetVar("CalcyNum")+"! "+player.GetVar("CalcyError"));	
  }
}

function processAria(idtag,uppercase)
{
    var aria;

    var ret=0; 

$("div[aria-label*='||']").each(function () {

aria = $(this).attr("aria-label").split("||");

if ((aria[1].length>0))
 {
  
  $(this).attr("aria-label",aria[1]);  

 } 
 else
 {
  $(this).removeAttr("aria-label");
  $(this).attr("aria-hidden","true"); 
 } 

ret++;
if (uppercase && uppercase == true)
{
$(this).attr(idtag,aria[0].toUpperCase());
}
else
{
$(this).attr(idtag,aria[0]);  
}
})

return ret;

}

ZBoard.Gameboard = function(startstep,maxsteps,circular) {
	
    var stepuid;
	this.history = [];
	this.players = [];
	this.steps = [];
	this.comms = [];
	this.maxsteps = maxsteps;
	this.startstep = startstep;
	this.circular = circular;
	this.addStep(0,"STEP0",false);
	for (var i=1; i<=maxsteps; i++)
	{
		
		this.addStep(i,"STEP"+i,false);

	}

    
    
	return this;
};

ZBoard.Gameboard.prototype.addHistory = function(dice,expression,startpoint,endpoint,result)
{
	var myhistory = {};
	history.line = "Dice: "+dice+". Calcylation: "+expression+". Move from tile "+startpoint+" to tile "+endpoint+". Picked up: "+result+"." 
	this.history.push(myhistory);
}


ZBoard.Gameboard.prototype.reloadData = function (jsondata)
{
	var mydata = JSON.parse(jsondata);
	var stepuid;
	this.steps = []
	this.maxsteps = mydata.maxsteps;
	this.startstep = mydata.startstep;
	this.history = mydata.history;
	for (var i=1; i<=mydata.maxsteps; i++)
	{
		
		this.addStep(i,"STEP"+i,mydata.steps[i+1].blocked,mydata.steps[i+1].passcode,mydata.steps[i+1].landcode,mydata.steps[i+1].passcounter,mydata.steps[i+1].landcounter);
	}
	

	this.addPlayer(mydata.players[0].playerid,mydata.players[0].playername,mydata.players[0].playerpos);
	this.moveuiPlayer(mydata.players[0].playerid,"STEP"+mydata.players[0].playerpos,999);
	//this.gomovePlayer("Player Character","STEP"+mydata.players[0].playerpos);




}


ZBoard.Gameboard.prototype.saveBoard = function()
{


	return JSON.stringify(this);
}


ZBoard.Comms = function (commsid,textid,sltextvar,commx,commy,textx,texty,lastMessage,targetid) {
	this.statusid = null;
	this.commsid = commsid;
	this.textid = textid;
	this.sltextvar = sltextvar;
	this.commx = commx;
	this.commy = commy;
	this.textx = textx
	this.texty = texty
	this.lastMessage = lastMessage
	this.targetid = targetid;



};


ZBoard.Gameboard.prototype.addComms = function (commsid,textid,sltextvar,commx,commy,textx,texty,lastMessage,targetid) {
	
    
	
	var newcomms = new ZBoard.Comms(commsid,textid,sltextvar,commx,commy,textx,texty,lastMessage,targetid); 

	this.comms.push(newcomms);
}





ZBoard.Gameboard.prototype.showMessage = function(id,message)
{
	var comms = this.comms[id];

		

	if (message!==undefined)
	{
		comms.lastMessage = message;
	}
	


var zindex;

var location = "top";

var toggle = true;
 
var dragname = comms.commsid;

var targetname = comms.targetid;

var messagename = comms.textid;

 
var slplayer = GetPlayer();

var target = $("[game-hexid='"+targetname+"']"); 

 

var p = $("[game-hexid='"+dragname+"']");


var message = $("[game-hexid='GMESSAGE']");



var adjx=0;
var adjy=0;


 if (target.length  && p.length)
 { 



var newY = Math.round((target.height()-p.height())/2);
var newX = Math.round((target.width()-p.width())/2);


p.css("display","block");
var targetZ = target.css("z-index");
var lightbox = target.parents().find(".lightbox");

var lbscale = 1;
var ptop = 0;
var pleft = 0;

p.removeClass('hidden');

if (zindex!==undefined)
{
p.css('z-index',zindex);   
}

else
{
 p.css('z-index',targetZ+1);    
}


var targetParent = target.parent();




var tbound = target.get(0).getBoundingClientRect();

var pbound = p.get(0).getBoundingClientRect();



if (location == "top")
{
  adjx = Math.round(pbound.height*0.7);
  adjy = -Math.round(pbound.height*0.7)
}



var modx =Math.round((pbound.width/100)*10); 
var mody =Math.round((pbound.height/100)*10);
var tx = Math.abs(pbound.width-tbound.width)/2+modx;
var ty = Math.abs(pbound.height-tbound.height)/2;
var cmessage = slplayer.GetVar("Message");
if (toggle==true)
{

	p.css("opacity","0.1");
	message.css("z-index",p.css('z-index')+1);
	
	slplayer.SetVar("Message",comms.lastMessage);
	
}	

for (var i=1; i<100; i++)
{ 
p.offset({ top: target.get(0).getBoundingClientRect().bottom-pbound.height+mody+adjy+$(document).scrollTop(), left: target.get(0).getBoundingClientRect().left-tx+adjx});
message.offset ({top:p.get(0).getBoundingClientRect().top+10+$(document).scrollTop(), left:p.get(0).getBoundingClientRect().left+10 });
}
  //p.css({ top: tbound.top+'px', left: tbound.left+'px'});



if (toggle==true)
{
	p.hide();
	
	message.hide();
	p.css("opacity",1);
	message.css("opacity",1);
	p.toggle( "slow", function() {
		if (xtm!==null) {clearTimeout(xtm); }
     xtm = setTimeout(function() {p.css("opacity",0.01); message.css("opacity",0.01); xtm = null; slplayer.SetVar("Message","");}, 10000);
  comms.statusid = xtm;
  });
	
	message.toggle( "slow", function() {
		
     
  });
}




}

}








//-------------------------------------------------------------------------------------------------------------------------------------------

ZBoard.Step = function (stepid,uid,blocked,passcode,landcode,passcounter,landcounter,item) {
	this.stepid = stepid;
	this.stepuid = uid;
	this.blocked = blocked;
	this.passcode = passcode;
	this.landcode = landcode;
	this.passcounter = (passcounter !== undefined) ? passcounter : 0;
	this.landcounter = (landcounter !== undefined) ? landcounter : 0;
	this.item = item;



};

ZBoard.Step.prototype.getID = function () {
	return this.stepid;
};

ZBoard.Step.prototype.getBlocked = function () {
	return this.blocked;
};

ZBoard.Step.prototype.setBlocked = function (blocked) {
	return this.blocked = blocked;
};

ZBoard.Gameboard.prototype.getAbsoluteStep = function (position,relative) {
	var abs = 0;
	var gboard = this;
	var start = gboard.startstep;
	var end = gboard.maxsteps;
	var finalpos = position+relative;

	if (finalpos>gboard.maxsteps)
{
  
  finalpos = finalpos-(gboard.maxsteps);
}

if (finalpos<gboard.startstep)
{
  
  finalpos = (gboard.maxsteps)+finalpos;
}
	
	return finalpos;
};

ZBoard.Gameboard.Player = function (id,name,start)
{
	this.playerid = id;
	this.playername = name;
	this.playerpos = start;
	this.ismoving = false;

	return this;
}

ZBoard.Gameboard.Player.prototype.getID = function()
{
   return this.playerid;	
}

ZBoard.Gameboard.Player.prototype.getName = function()
{
   return this.playername;	
}

ZBoard.Gameboard.Player.prototype.getPos= function()
{
   return this.playerpos;	
}

ZBoard.Gameboard.Player.prototype.setPos= function(pos)
{
   return this.playerpos = pos;	
}


ZBoard.Gameboard.Player.prototype.getPlayer= function(id)
{
   return this;	
}

ZBoard.Gameboard.prototype.findPlayer= function(id)
{
   
   var player = this.players.find(function(element) {
 
  return (element.playerid == id)
});
   return player;	
}





ZBoard.Gameboard.prototype.addPlayer= function(id,name,pos)
{
   
   var player = this.findPlayer(id);
   var slplayer = GetPlayer();
   var soundsource = slplayer.GetVar("WebObjectFolder");

   if (player == undefined)
   {	
   player = new ZBoard.Gameboard.Player(id,name,pos);
   player.pindex = this.players.length;
   this.players.push(player);

 
}
 else
 {
 	this.players[player.pindex].playerpos = pos;
 	this.players[player.pindex].playername = name;

 }
   
   $("[game-hexid='"+player.playerid+"']").append("<audio id='zaudio'  src='story_content/WebObjects/"+soundsource+"/stepsound.wav' type='audio/mpeg'></audio>");

   zstepsound = document.getElementById("zaudio"); 

}

ZBoard.Gameboard.prototype.moveuiPlayer=function(dragname,targetname,zindex)
{
 
var slplayer = GetPlayer();

var target = $("[game-hexid='"+targetname+"']");  


var p = $("[game-hexid='"+dragname+"']");

var message = $("[game-hexid='GMESSAGE']");

var adjx=0;
var adjy=0;


 if (target.length  && p.length)
 { 



var newY = Math.round((target.height()-p.height())/2);
var newX = Math.round((target.width()-p.width())/2);


p.css("display","block");
var targetZ = target.css("z-index");
var lightbox = target.parents().find(".lightbox");

var lbscale = 1;
var ptop = 0;
var pleft = 0;

p.removeClass('hidden');

if (zindex!==undefined)
{
p.css('z-index',zindex);   
}

else
{
 p.css('z-index',targetZ+1);    
}

var targetParent = target.parent();
//console.log("tar ",targetParent);
p.detach().appendTo(targetParent);



var tbound = target.get(0).getBoundingClientRect();

var pbound = p.get(0).getBoundingClientRect();






var modx =Math.round((pbound.width/100)*10); 
var mody =Math.round((pbound.height/100)*10);
var tx = Math.abs(pbound.width-tbound.width)/2+modx;
var ty = Math.abs(pbound.height-tbound.height)/2;


for (var i=1; i<4; i++)
{
 
p.offset({ top: target.get(0).getBoundingClientRect().bottom-pbound.height+mody+$(document).scrollTop(), left: target.get(0).getBoundingClientRect().left-tx});

}
  //p.css({ top: tbound.top+'px', left: tbound.left+'px'});




}

}


ZBoard.Gameboard.prototype.nudgePlayer= function(id,relpos,delay)
{
var gboard = this;
var player = this.findPlayer(id);
var currpos = player.getPos();
var targetpos = currpos+relpos;
var slplayer = GetPlayer();
//targetpos = (targetpos>gboard.maxsteps) ? gboard.maxsteps : targetpos;
var returnstatus=0;

if (Math.abs(relpos)>this.maxsteps)
{

gboard.showMessage(0,"Max steps I can take is "+this.maxsteps+"!");
returnstatus = 1;
}	

else

{	
if (player.ismoving)
{

  setTimeout(function() {gboard.nudgePlayer(id,relpos,delay)}, 2000);
}
else
{
  player.ismoving = true;
  gboard.gomovePlayer(id,targetpos,delay);


}

}

return returnstatus;
}

ZBoard.Gameboard.prototype.movePlayer= function(id,pos,delay)
{
var gboard = this;
var player = this.findPlayer(id);
pos = (pos>gboard.maxsteps) ? gboard.maxsteps : pos;

if (player.ismoving)
{
 
  setTimeout(function() {gboard.movePlayer(id,pos,delay)}, 2000);
}
else
{
  player.ismoving = true;
  gboard.gomovePlayer(id,pos,delay);

}

}

ZBoard.Gameboard.prototype.gomovePlayer= function(id,pos,delay)
{
   
var slplayer = GetPlayer();
var gboard = this;
var player = this.findPlayer(id);
var currpos = player.getPos();
dir = 0;
var dir = ((pos-currpos)>0) ? 1 : -1;
var nextpos;
var uid;



if (delay == undefined) delay = 0;

if (currpos!==pos)
{
nextpos = currpos+1*dir;
if (nextpos>gboard.maxsteps)
{
  nextpos = gboard.startstep;
  pos = pos-(gboard.maxsteps);
}

if (nextpos<gboard.startstep)
{
  nextpos = gboard.maxsteps;
  pos = (gboard.maxsteps)+pos;
}




player.setPos(nextpos);
this.moveuiPlayer(id,"STEP"+nextpos,999);
if (zstepsound !== null)
{ 
zstepsound.play();    
}
   var step = gboard.getStep(nextpos);
   if (step !== undefined)
   {	
   
   uid = step.stepuid;
   if (pos==nextpos)
   {
     
     step.landcounter++;
     this.setStepLandCounter(step.stepid,step.landcounter);
     if (step.item)
     {
     	this.stepLand(step);
     }

   
   }
   else
   {
   	 step.passcounter++;
   	 
   	 this.setStepPassCounter(step.stepid,step.passcounter);
   }
   

  

    setTimeout(function() {gboard.gomovePlayer(id,pos,delay)}, delay);

   }
}

else
{
	player.ismoving = false;
	player.setPos(pos);
this.moveuiPlayer(id,"STEP"+pos,999);
	

	return pos;
}	



}

ZBoard.Gameboard.prototype.stepLand = function (step)
{
var slplayer = GetPlayer();
var item = step.item;

if (item.indexOf("STAR") == 0)
{ 
	slplayer.SetVar("GMoney",slplayer.GetVar("GMoney")+slplayer.GetVar("DiceUsed")*slplayer.GetVar("GStar"));
     	slplayer.SetVar("Message","Number of dice used ("+slplayer.GetVar("DiceUsed")+") * Star points ("+slplayer.GetVar("GStar")+" = "+slplayer.GetVar("DiceUsed")*slplayer.GetVar("GStar"))
     	//mygame.showMessage("0",slplayer.GetVar("Message"));
     	slplayer.SetVar("ShowScore",slplayer.GetVar("ShowScore")+1)
     	mygame.removeStepItem(step.stepid);

}

if (item==("CAP6"))
{ 
slplayer.SetVar("GMoney",slplayer.GetVar("GMoney")*2);
     	slplayer.SetVar("Message","Double down!!")
     	//mygame.showMessage("0",slplayer.GetVar("Message"));
     	slplayer.SetVar("ShowDouble",slplayer.GetVar("ShowDouble")+1)
     	mygame.removeStepItem(step.stepid);
}
}


ZBoard.Gameboard.prototype.getStars= function()

{

var gboard = this;

var stars = gboard.steps.filter(function (step) {
  return (step.item !== undefined && step.item.indexOf("STAR")==0);
})
.map (function(step)
{
return step.stepid;
}) 

return stars;

}

ZBoard.Gameboard.prototype.setStepPass= function(id,code)

{

var gboard = this;
var mystep = gboard.getStep(id);

gboard.steps[mystep.stepid].passcode = code;

}

ZBoard.Gameboard.prototype.setStepPassCounter= function(id,cnt)

{

var gboard = this;
var mystep = gboard.getStep(id);

gboard.steps[mystep.stepid].passcounter = cnt;
;

}

ZBoard.Gameboard.prototype.setStepLandCounter= function(id,cnt)

{

var gboard = this;
var mystep = gboard.getStep(id);

gboard.steps[mystep.stepid].landcounter = cnt;



}


ZBoard.Gameboard.prototype.setStepItem= function(id,item)

{

var gboard = this;
var mystep = gboard.getStep(id);

gboard.steps[mystep.stepid].item = item;


}


ZBoard.Gameboard.prototype.getStepItem= function(id)

{

var gboard = this;
var mystep = gboard.getStep(id);


return gboard.steps[mystep.stepid].item;


}


ZBoard.Gameboard.prototype.removeStepItem= function(id)

{

var gboard = this;
var mystep = gboard.getStep(id);


$("[game-hexid='"+mystep.item+"']").hide();

gboard.steps[mystep.stepid].item = "";



}



ZBoard.Gameboard.prototype.getStep= function(id)
{

	var board = this;
	
	var step = board.steps.find(function(element) {
  return ((element.stepid == id) || (element.stepuid == id))
});

return step;
	
}






ZBoard.Gameboard.prototype.addStep= function(id,uid,blocked,passcode,landcode,passcounter,landcounter,item)
{

	
	var newstep = new ZBoard.Step(id,uid,blocked,passcode,landcode,passcounter,landcounter,item); 

	this.steps.push(newstep);
}






