import { useEffect, useState } from "react";
import API from "../api/axios";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function AttendanceChart() {
  const [data, setData] = useState([]);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await API.get("/attendance/stats");
      // res.data = [{date:'2025-11-01', present:10, absent:2}, ...]
      setData(res.data.map((r) => ({ date: r.date, present: r.present, absent: r.absent })));
    } catch (err) {
      console.error(err);
    }
  };

  if (!data.length) return <p>No attendance stats</p>;

  return (
    <div style={{ width: "100%", height: 300 }}>
      <ResponsiveContainer>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="date" />
          <YAxis />
          <Tooltip />
          <Line type="monotone" dataKey="present" stroke="#4f46e5" />
          <Line type="monotone" dataKey="absent" stroke="#ef4444" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
