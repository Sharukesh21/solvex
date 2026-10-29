"use client";

import { useState } from "react";
import { chatApi } from "@/api/chat";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Bot, User } from "lucide-react";

export default function MentorPage() {
  const [message, setMessage] = useState("");
  const [chatHistory, setChatHistory] = useState<{role: string, content: string}[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSend() {
    if (!message.trim()) return;
    
    const newHistory = [...chatHistory, { role: "user", content: message }];
    setChatHistory(newHistory);
    setMessage("");
    setIsLoading(true);

    try {
      // Pass the actual string directly to the backend
      const data = await chatApi.askMentor(message);
      setChatHistory([...newHistory, { role: "mentor", content: data.answer }]);
    } catch (error) {
      setChatHistory([...newHistory, { role: "mentor", content: "Sorry, the AI Mentor service is currently unreachable." }]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="p-8 max-w-4xl mx-auto h-screen flex flex-col">
      <h1 className="text-4xl font-bold tracking-tight mb-8">AI Study Mentor</h1>
      
      <Card className="flex-1 flex flex-col bg-zinc-900 border-zinc-800 overflow-hidden">
        <CardHeader className="border-b border-zinc-800 bg-zinc-950/50">
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-indigo-400" />
            PhysicsAI Tutor
          </CardTitle>
        </CardHeader>
        
        <CardContent className="flex-1 overflow-y-auto p-6 space-y-6">
          {chatHistory.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-zinc-500">
              <Bot className="h-16 w-16 mb-4 opacity-20" />
              <p>Ask a question to start your Socratic learning session.</p>
            </div>
          ) : (
            chatHistory.map((chat, idx) => (
              <div key={idx} className={`flex gap-4 ${chat.role === "user" ? "justify-end" : "justify-start"}`}>
                {chat.role === "mentor" && (
                  <div className="h-8 w-8 rounded-full bg-indigo-500/20 flex items-center justify-center shrink-0">
                    <Bot className="h-4 w-4 text-indigo-400" />
                  </div>
                )}
                <div className={`p-4 rounded-xl max-w-[80%] ${chat.role === "user" ? "bg-indigo-600 text-white" : "bg-zinc-800 text-zinc-200"}`}>
                  {chat.content}
                </div>
                {chat.role === "user" && (
                  <div className="h-8 w-8 rounded-full bg-zinc-700 flex items-center justify-center shrink-0">
                    <User className="h-4 w-4 text-zinc-300" />
                  </div>
                )}
              </div>
            ))
          )}
          {isLoading && (
            <div className="flex gap-4 justify-start">
               <div className="h-8 w-8 rounded-full bg-indigo-500/20 flex items-center justify-center shrink-0">
                  <Bot className="h-4 w-4 text-indigo-400" />
                </div>
                <div className="p-4 rounded-xl bg-zinc-800 text-zinc-400 flex space-x-2 items-center">
                  <div className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce" />
                  <div className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
                  <div className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce" style={{ animationDelay: "0.4s" }} />
                </div>
            </div>
          )}
        </CardContent>

        <CardFooter className="p-4 border-t border-zinc-800 bg-zinc-950/50">
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSend(); }} 
            className="flex w-full gap-2"
          >
            <input 
              className="flex-1 bg-zinc-800 border-zinc-700 rounded-md px-4 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="E.g., Can you explain Faraday's Law?"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              disabled={isLoading}
            />
            <Button type="submit" disabled={isLoading || !message.trim()} className="bg-indigo-600 hover:bg-indigo-700">
              Send
            </Button>
          </form>
        </CardFooter>
      </Card>
    </div>
  );
}
