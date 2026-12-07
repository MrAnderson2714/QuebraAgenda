// Formula original preservada integralmente.
function aggN(r){const vb=sum(r,'VB'),ins=sum(r,'INS'),des=sum(r,'DES'),ins3=sum(r,'INS_3D');return{vb,ins,des,ins3,vl:vb-des,gross:div(ins,vb),net:div(ins-des,vb),ides:div(des,vb),i3:div(ins3,ins)}}
