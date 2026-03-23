const API_BASE_URL = "http://localhost:8000/api/v1";

export const api = {
    /**
     * Send a chat message to the AI
     * @param {Array} history - List of previous messages {role, parts: [text]}
     * @param {string} message - The new message text
     * @returns {Promise<string>} - The AI's response text
     */
    chat: async (history, message) => {
        try {
            const response = await fetch(`${API_BASE_URL}/chat`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ history, message }),
            });

            if (!response.ok) {
                throw new Error(`API Error: ${response.statusText}`);
            }

            const data = await response.json();
            return data?.response ?? data?.reply ?? data?.message ?? "";
        } catch (error) {
            console.error("Chat API call failed:", error);
            throw error;
        }
    },

    /**
     * Trigger story generation
     * @param {string} topic - The story topic/prompt
     * @param {string} uid - The current user's ID
     * @returns {Promise<Object>} - The job status and ID
     */
    generateStory: async (topic, uid) => {
        try {
            const response = await fetch(`${API_BASE_URL}/story/generate`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ topic, uid }),
            });

            if (!response.ok) {
                throw new Error(`API Error: ${response.statusText}`);
            }

            return await response.json();
        } catch (error) {
            console.error("Story Generation API call failed:", error);
            throw error;
        }
    },

    /**
     * List all stories from local storage
     * @returns {Promise<Array>} - Array of story metadata objects
     */
    listStories: async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/story/list`, {
                method: "GET",
                headers: { "Content-Type": "application/json" },
            });

            if (!response.ok) {
                throw new Error(`API Error: ${response.statusText}`);
            }

            const data = await response.json();
            return data.stories || [];
        } catch (error) {
            console.error("List Stories API call failed:", error);
            throw error;
        }
    },

    /**
     * Get a specific story by ID
     * @param {string} storyId - The story ID
     * @returns {Promise<Object>} - Complete story data with chapters
     */
    getStory: async (storyId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/story/${storyId}`, {
                method: "GET",
                headers: { "Content-Type": "application/json" },
            });

            if (!response.ok) {
                throw new Error(`API Error: ${response.statusText}`);
            }

            return await response.json();
        } catch (error) {
            console.error("Get Story API call failed:", error);
            throw error;
        }
    },

    /**
     * Get live status for a story generation job
     * @param {string} jobId - Story generation job ID
     * @returns {Promise<Object>} - Job status, logs, progress and outputs
     */
    getStoryJobStatus: async (jobId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/story/jobs/${jobId}`, {
                method: "GET",
                headers: { "Content-Type": "application/json" },
            });

            if (!response.ok) {
                throw new Error(`API Error: ${response.statusText}`);
            }

            return await response.json();
        } catch (error) {
            console.error("Get Story Job Status API call failed:", error);
            throw error;
        }
    }
};
