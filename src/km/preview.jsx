import {useState} from "react";
import {createRoot} from "react-dom/client";
import "../index.css";
import "../App.css";
import "../teszt/testMode.css";
import KmDesk from "./KmDesk.jsx";
import {readAdventure,writeAdventure,sampleCharacter} from "../teszt/localAdventure.js";

const storage={
  getItem:key=>window.localStorage.getItem("kaosz-km-preview:"+key),
  setItem:(key,raw)=>window.localStorage.setItem("kaosz-km-preview:"+key,raw),
};
const characters=[sampleCharacter,{...sampleCharacter,id:"teszt-or",name:"Bázis, a kapuőr"}];
function Preview(){
  const [adventure,setAdventure]=useState(()=>readAdventure(storage));
  const [storageFailed,setStorageFailed]=useState(adventure.blocked);
  return <div className="app test-app km-preview"><main className="workspace-screen">
    {storageFailed&&<p role="alert">A mentés nem sikerült. A változtatások csak a mostani munkamenetben látszanak.</p>}
    <KmDesk preview characters={characters} adventure={adventure} onChange={next=>{setAdventure(next);setStorageFailed(!writeAdventure(storage,next));}}/>
  </main></div>;
}
createRoot(document.getElementById("root")).render(<Preview/>);
