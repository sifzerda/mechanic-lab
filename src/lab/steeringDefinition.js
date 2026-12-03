const parameter=(id,label,description,min,max,step,unit,scale)=>({id,label,description,min,max,step,unit,scale});
export const STEERING_PARAMETERS=[
  parameter("rackCondition","Steering rack condition","Wear increases steering play and slows response.",0,1,.05,"%",100),
  parameter("leftToe","Left wheel toe offset","Positive values turn the left wheel inward.",-8,8,.25,"°",1),
  parameter("rightToe","Right wheel toe offset","Positive values turn the right wheel inward.",-8,8,.25,"°",1),
  parameter("returnStrength","Self-centring strength","Adjusts return to centre after releasing steering.",0,2,.05,"x",1),
];
