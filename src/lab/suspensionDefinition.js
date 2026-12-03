const parameter=(id,label,description,min,max,step,unit,scale)=>({id,label,description,min,max,step,unit,scale});
export const SUSPENSION_PARAMETERS=[
  parameter("compressionMultiplier","Compression damping","Resistance as suspension compresses.",0,2,.05,"x",1),
  parameter("reboundMultiplier","Rebound damping","Resistance as suspension extends.",0,2,.05,"x",1),
  parameter("damperCondition","Shock absorber condition","Worn dampers lose damping and may fade when hot.",0,1,.05,"%",100),
  parameter("bushingCondition","Bushing condition","Worn bushings increase visual camber deflection and reduce lateral grip slightly.",0,1,.05,"%",100),
];
