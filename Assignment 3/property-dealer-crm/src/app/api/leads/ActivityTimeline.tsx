"use client";

import { useEffect, useState } from "react";
import axios from "axios";

interface Props {
  leadId: string;
}

export default function ActivityTimeline({
  leadId,
}: Props) {
  const [activities, setActivities] = useState([]);

  useEffect(() => {
    fetchActivities();
  }, []);

  const fetchActivities = async () => {
    try {
      const res = await axios.get(
        `/api/activity/${leadId}`
      );

      setActivities(res.data.activities);
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <div className="mt-8">
      <h2 className="text-2xl font-bold mb-4">
        Activity Timeline
      </h2>

      <div className="space-y-4">
        {activities.length === 0 ? (
          <p>No activity found</p>
        ) : (
          activities.map((item: any) => (
            <div
              key={item._id}
              className="border rounded-lg p-4 shadow-sm"
            >
              <h3 className="font-semibold">
                {item.action}
              </h3>

              <p className="text-sm text-gray-600">
                {item.description}
              </p>

              <p className="text-sm mt-2">
                By: {item.performedBy?.name || "System"}
              </p>

              <p className="text-xs text-gray-500">
                {new Date(
                  item.createdAt
                ).toLocaleString()}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}