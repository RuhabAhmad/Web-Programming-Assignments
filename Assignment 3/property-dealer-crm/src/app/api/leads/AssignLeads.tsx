"use client";

import { useEffect, useState } from "react";
import axios from "axios";

interface Props {
  leadId: string;
}

export default function AssignLead({
  leadId,
}: Props) {
  const [agents, setAgents] = useState([]);
  const [selectedAgent, setSelectedAgent] = useState("");

  useEffect(() => {
    fetchAgents();
  }, []);

  const fetchAgents = async () => {
    try {
      const res = await axios.get(
        "/api/users/agents"
      );
      setAgents(res.data.agents);
    } catch (error) {
      console.log(error);
    }
  };

  const assignLead = async () => {
    if (!selectedAgent) {
      alert("Please select an agent");
      return;
    }

    try {
      await axios.put("/api/leads/assign", {
        leadId,
        agentId: selectedAgent,
      });

      alert("Lead assigned successfully");
    } catch (error) {
      alert("Assignment failed");
    }
  };

  return (
    <div className="space-y-3">
      <select
        className="border p-2 rounded w-full"
        value={selectedAgent}
        onChange={(e) =>
          setSelectedAgent(e.target.value)
        }
      >
        <option value="">
          Select Agent
        </option>

        {agents.map((agent: any) => (
          <option
            key={agent._id}
            value={agent._id}
          >
            {agent.name} ({agent.email})
          </option>
        ))}
      </select>

      <button
        onClick={assignLead}
        className="bg-black text-white px-4 py-2 rounded"
      >
        Assign Lead
      </button>
    </div>
  );
}