from google import genai
from dotenv import load_dotenv
import os

load_dotenv()
c = genai.Client(api_key=os.environ['GEMINI_API_KEY'])
for m in c.models.list():
    actions = m.supported_actions if m.supported_actions else []
    if 'generateContent' in actions:
        print(m.name)
