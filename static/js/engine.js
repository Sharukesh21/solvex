(function() {
    const doc = window.parent.document || document;
    
    function getTelemetry() {
        const tel = doc.getElementById("active-chapter-telemetry");
        if (!tel) return { chapter: "Electrostatics", personality: "Friendly Mentor" };
        return {
            chapter: tel.getAttribute("data-chapter") || "Electrostatics",
            personality: tel.getAttribute("data-personality") || "Friendly Mentor"
        };
    }
    
    function getThemeColors(personality) {
        switch(personality) {
            case "Strict Teacher": return { main: "#FF3131", rgba: "rgba(255, 49, 49, " };
            case "Exam Coach": return { main: "#FFD700", rgba: "rgba(255, 215, 0, " };
            case "Fast Revision Mentor": return { main: "#A06BFF", rgba: "rgba(160, 107, 255, " };
            default: return { main: "#32D6FF", rgba: "rgba(50, 214, 255, " };
        }
    }

    // Simplified animation loop for performance
    setInterval(() => {
        const telemetry = getTelemetry();
        const colors = getThemeColors(telemetry.personality);
        
        doc.documentElement.style.setProperty("--neon", colors.main);
        doc.documentElement.style.setProperty("--neon-rgba-15", colors.rgba + "0.15)");
        doc.documentElement.style.setProperty("--neon-rgba-30", colors.rgba + "0.3)");
        doc.documentElement.style.setProperty("--neon-rgba-50", colors.rgba + "0.5)");
    }, 2000);
})();
