import {applyShadowPolicy} from './world3d-shadow.mjs';
import {THREE} from '../characters/world-api.mjs';

export function addTavernMeal(world,own,socket){
  const meal=new THREE.Group();
  meal.name='Tavern soban and tableware';
  meal.position.set(socket.x,socket.z,socket.y);
  meal.rotation.y=socket.rotation;
  meal.scale.setScalar(socket.scale);
  world.add(meal);

  const finish=(color,roughness)=>own(new THREE.MeshStandardMaterial({color,roughness}));
  const lacquer=finish(0x49291b,.74),edge=finish(0x63412b,.65);
  const clay=finish(0xa39b79,.52),lip=finish(0x827252,.55),brass=finish(0x98846a,.48);
  function place(geometry,material,x,y,z,parent=meal){
    const mesh=new THREE.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    applyShadowPolicy(mesh);
    parent.add(mesh);
    return mesh;
  }
  const profile=points=>own(new THREE.LatheGeometry(points.map(([r,h])=>new THREE.Vector2(r,h)),24));
  place(profile([[0,.133],[.182,.133],[.215,.153],[.221,.178],[.217,.193],[.207,.195],[.199,.183],[0,.183]]),
    lacquer,0,0,0);
  place(profile([[.213,.180],[.218,.182],[.218,.192],[.214,.195],[.208,.194]]),edge,0,0,0);
  const leg=new THREE.Shape();
  leg.moveTo(.141,.137);leg.lineTo(.175,.137);
  leg.quadraticCurveTo(.182,.106,.162,.082);
  leg.quadraticCurveTo(.142,.049,.175,.006);
  leg.lineTo(.146,.006);leg.quadraticCurveTo(.111,.043,.131,.084);
  leg.quadraticCurveTo(.146,.110,.141,.137);
  const legMesh=own(new THREE.ExtrudeGeometry(leg,{depth:.022,bevelThickness:.003,bevelSize:.003,bevelSegments:1}));
  for(let i=0;i<4;i++)place(legMesh,lacquer,0,0,0).rotation.y=(i+.5)*Math.PI/2;

  const dishY=.183;
  place(profile([[0,.001],[.035,.001],[.040,.008],[.038,.011],[.061,.026],[.085,.061],[.090,.084],
    [.087,.090],[.081,.086],[.076,.066],[.055,.039],[.032,.023],[0,.022]]),clay,-.046,dishY,-.018);
  place(profile([[.088,.081],[.090,.084],[.087,.090],[.083,.089]]),lip,-.046,dishY,-.018);
  place(profile([[0,0],[.031,0],[.048,.012],[.051,.022],[.047,.023],[.043,.017],[.030,.011],[0,.011]]),
    clay,.048,dishY,.092);

  const cutlery=new THREE.Group();
  cutlery.position.set(.123,dishY,0);
  cutlery.rotation.y=.23;
  meal.add(cutlery);
  const stick=own(new THREE.CylinderGeometry(.0025,.0045,.182,6).rotateX(Math.PI/2));
  place(stick,lacquer,-.011,.006,0,cutlery);
  place(stick,lacquer,.001,.006,0,cutlery);
  place(own(new THREE.CylinderGeometry(.0035,.004,.146,8).rotateX(Math.PI/2)),
    brass,.021,.006,-.015,cutlery);
  place(own(new THREE.SphereGeometry(1,14,8)),brass,.021,.007,.071,cutlery).scale.set(.016,.005,.023);
}
