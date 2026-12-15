// Deterministic development fixtures. The production entry never imports this module.
import type { Bar, Frame, Market, Snapshot } from './markets'
const prices=[67432.18,3521.74,152.36,592.4, .5284,.121,21,40,.1438,16,.42,.11,470,84,6,37,10,1.4,.09,.000024,311,89,.000012,100,.82,.03,.73,.96,.06,6,1.6,.17,.003,11,3,25,.95,.64,1,.08,8,8,26,2.4,3,4,30,.9,5,.42,2338.56,29.48,1.08246,1.27351]
const hour=3600, day=24*hour
export const asOf=Date.UTC(2026,5,15,12)/1000

export function aggregate(source:Bar[],frame:Frame){
  const seconds={'1m':60,'5m':300,'15m':900,'1h':hour,'4h':4*hour,'1D':day,'1W':7*day,'1M':0}[frame]
  const offset=frame==='1W'?4*day:0
  const result:Bar[]=[]
  for(const b of source){
    const date=new Date(b.time*1000)
    const time=frame==='1M'?Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),1)/1000:
      Math.floor((b.time-offset)/seconds)*seconds+offset
    const last=result.at(-1)
    if(last?.time===time){
      last.high=Math.max(last.high,b.high)
      last.low=Math.min(last.low,b.low)
      last.close=b.close
    }else result.push({...b,time})
  }
  return result
}

export function simulate(m:Market):Record<Frame,Snapshot>{
  let seed=(m.index+1)*193+([4,3,50,52].includes(m.index)?41:0)
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  const price=prices[m.index]!
  const volatility=m.group==='Forex'?.00055:m.group==='Metals'?.0016:.004
  let current=price
  // Generate backwards from a fixed closing price, then combine into UTC buckets.
  function history(count:number,step:number,end:number,scale:number){
    const out:Bar[]=[]
    for(let i=1;i<=count;i++){
      const close=current
      const noise=random()+random()+random()-1.5
      const drift=m.index===0 && step===hour && i<150 ? (Math.sin(i/7)*.46+.13) : 0
      const open=close*Math.exp(-(noise+drift)*scale)
      const high=Math.max(open,close)*(1+random()*.55*scale)
      const low=Math.min(open,close)*(1-random()*.55*scale)
      out.push({time:end-step*i,open,high,low,close})
      current=open
    }
    return out.reverse()
  }
  const hours=history(24*120+12,hour,asOf,volatility)
  const daily=history(365*5,day,asOf-120*day-12*hour,volatility*4)
  // Fill in the most recent 48 hours with minute bars, keeping hourly endpoints.
  const minutes:Bar[]=[]
  for(const b of hours.slice(-48)){
    let open=b.open
    for(let i=0;i<60;i++){
      const close=i===59?b.close:open+(b.close-open)/(60-i)+(random()-.5)*volatility*b.close*.23
      minutes.push({time:b.time+i*60,open,close,high:Math.max(open,close)+random()*volatility*b.close*.07,low:Math.min(open,close)-random()*volatility*b.close*.07})
      open=close
    }
  }
  hours.splice(-48,48,...aggregate(minutes,'1h'))
  const days=[...daily,...aggregate(hours,'1D')]
  const recent=hours.slice(-24)
  const summary=aggregate(recent.map((b,i)=>({...b,time:i*hour})),'1D')[0]!
  summary.time=asOf-day
  const spark=aggregate(minutes,'15m').slice(-96).map(b=>b.close)
  function snapshot(bars:Bar[]){return {bars,day:summary,spark}}
  return {'1m':snapshot(minutes),'5m':snapshot(aggregate(minutes,'5m')),'15m':snapshot(aggregate(minutes,'15m')),
    '1h':snapshot(hours),'4h':snapshot(aggregate(hours,'4h')),'1D':snapshot(days),
    '1W':snapshot(aggregate(days,'1W').slice(1)),'1M':snapshot(aggregate(days,'1M').slice(1))}
}
