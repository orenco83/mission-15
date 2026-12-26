import React, {useEffect, useState} from "react";
import {useLocalToday} from "./calendar";
import {startOfWeek} from "./weekly-progress";

function message({history,custom,preferences,today}) {
  const activity = MissionHistory.dailyActivity(history,custom,today);
  const start = MissionHistory.localDay(startOfWeek(today));
  const dates = Object.keys(activity);
  const active = dates.filter(date=>date>=start).length;
  const target = preferences?.target;
  const goalReached = target && active>=target;
  const goalMessage = [
    "Weekly goal reached",
    `You logged workouts on ${active} ${active===1?"day":"days"} this week. Take time to recover.`
  ];
  if (activity[today]) return goalReached ? goalMessage :
    ["Workout logged today","Take the rest of the day at your own pace."];
  const {hard} = MissionScheduler.recentTraining(history,today);
  if (hard) return ["Take time to recover","You marked a recent workout as hard. Rest is a good option today."];
  if (goalReached) return goalMessage;

  const [next] = MissionScheduler.trainingDates(today,preferences?.preferred || [],1,false);
  if (next && next!==today) {
    const day = new Date(next+"T12:00:00").toLocaleDateString("en-US",{weekday:"long"});
    return ["A day to rest",`Your next preferred training day is ${day}. Take today off if that works for you.`];
  }
  if (!dates.length) return [
    "Start when you’re ready",
    "Log a workout whenever it fits. Coaching uses dated workouts to track your week."
  ];
  if (!active) return ["A fresh week","Pick a workout that fits your energy, or give yourself a rest day."];
  return [
    "Keep your week steady",
    target ? `You’ve logged ${active} of your ${target} planned training days this week. Choose a pace that feels manageable.` :
      `You’ve logged workouts on ${active} ${active===1?"day":"days"} this week. Choose a pace that feels manageable.`
  ];
}

export default function Coaching({history,customHistory,preferences}) {
  const today = useLocalToday();
  const [,refresh] = useState(0);
  useEffect(()=>{
    const update = ()=>refresh(count=>count+1);
    window.addEventListener("mission-saved",update);
    return ()=>window.removeEventListener("mission-saved",update);
  },[]);
  const [title,body] = message({history,custom:customHistory(),preferences,today});
  return <details className="progressDisclosure coaching">
    <summary>Coaching<small>{title}</small></summary>
    <p>{body}</p>
  </details>;
}
