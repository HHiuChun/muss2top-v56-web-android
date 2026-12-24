type Anchor = (map:number)=>{x:number;y:number}|null;
export let helperAnchor:Anchor|undefined;
export function installHelperAnchor(fn:Anchor|undefined){helperAnchor=fn;}
