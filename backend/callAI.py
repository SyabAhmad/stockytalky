import os
from dotenv import load_dotenv
from groq import Groq

# Load environment variables from .env file
load_dotenv()

# Get the Groq API key from environment variables
api_key = os.environ.get("GROQ_API_KEY")

if not api_key:
    raise ValueError("GROQ_API_KEY not found in environment variables")

# Initialize the Groq client
client = Groq(api_key=api_key)

def call_groq_mcp(messages):
    """
    Call Groq API with messages and return response
    """
    try:
        chat_completion = client.chat.completions.create(
            messages=messages,
            model="openai/gpt-oss-120b",  # or whatever model you prefer
            temperature=0.7,
            max_tokens=1000
        )
        
        return chat_completion.choices[0].message.content
        
    except Exception as e:
        print(f"Error calling Groq API: {e}")
        return None