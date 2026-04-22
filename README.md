
# Social HUB - MERN Social Media Platform

## Overview
Social HUB is a full-stack social media application built using the MERN stack (MongoDB, Express.js, React.js, Node.js). It allows users to register, authenticate, create posts, interact with content (likes, comments, follows), and now includes a news feature for sharing and discussing news articles. This project was adapted from a GitHub repository as part of a college assignment to demonstrate full-stack development skills.

**Note:** This is a college project based on an open-source GitHub repository. It has been modified to include additional features like the news module for educational purposes.

## Features
- **User Authentication & Profiles**: Secure registration, login, password reset, and profile management with avatar uploads.
- **Posts & Content Sharing**: Create, edit, delete, and share posts with text, images, and videos. Includes a timeline feed and post interactions.
- **Social Interactions**: Like, comment, follow/unfollow users, and receive notifications.
- **News Feature** (New Addition): 
  - Publish and view news articles with titles, content, categories (e.g., politics, tech, sports), and images.
  - Interact with news via likes, comments, reactions (emojis), and sharing.
  - Filter news by categories, follow news sources, and save articles to folders (e.g., Saved, Current Affairs).
  - Dedicated news feed with trending topics and provider summaries.
- **Messaging**: Real-time chat with users, including voice notes and media sharing.
- **Admin Dashboard**: For admins to manage users, posts, spam reports, and audit logs.
- **Responsive Design**: Works on desktop and mobile devices with dark/light mode support.
- **Real-Time Updates**: Socket.io integration for live notifications and interactions.

## Tech Stack
- **Frontend**: React.js, Redux, Axios, Bootstrap, HTML5, CSS3, JavaScript
- **Backend**: Node.js, Express.js, JWT for authentication
- **Database**: MongoDB with Mongoose
- **Real-Time Communication**: Socket.io
- **File Uploads**: Cloudinary for image/video storage
- **Deployment**: (Optional) Can be deployed on platforms like Heroku, Vercel, or Netlify

## Installation
1. **Clone the Repository**:
   ```
   git clone https://github.com/your-username/mern-social-media.git
   cd mern-social-media
   ```

2. **Install Dependencies**:
   - For the backend (server):
     ```
     cd server
     npm install
     ```
   - For the frontend (client):
     ```
     cd client
     npm install
     ```

3. **Set Up Environment Variables**:
   - Create a `.env` file in the `server` folder with the following (replace with your values):
     ```
     MONGO_URI=your_mongodb_connection_string
     JWT_SECRET=your_jwt_secret
     CLOUDINARY_CLOUD_NAME=your_cloudinary_name
     CLOUDINARY_API_KEY=your_cloudinary_api_key
     CLOUDINARY_API_SECRET=your_cloudinary_api_secret
     CLIENT_URL=http://localhost:3000
     ```
   - Ensure MongoDB is running locally or use a cloud instance (e.g., MongoDB Atlas).

4. **Run the Application**:
   - Start the backend server:
     ```
     cd server
     npm start
     ```
   - Start the frontend client (in a new terminal):
     ```
     cd client
     npm start
     ```
   - Open your browser to `http://localhost:3000`.

## Usage
- Register or log in as a user or admin.
- Create posts, upload media, and interact with the feed.
- Explore the news section: Browse articles, filter by categories, like/comment/share, and manage saved news.
- Use the messaging feature for private chats.
- Admins can access the dashboard via `/admin` to manage the platform.

## Project Structure
```
mern-social-media/
├── client/          # React frontend
├── server/          # Node.js/Express backend
├── README.md        # This file
└── package.json     # Root dependencies (if any)
```

## Contributing
This is a college project, so contributions are not actively sought. However, for educational purposes:
- Fork the repository.
- Create a feature branch.
- Submit a pull request with detailed changes.

## License
This project is for educational use only and is based on an open-source GitHub repository. Please refer to the original repository's license for any restrictions.

## Acknowledgments
- Original project inspiration from [GitHub Repository Name/URL] (replace with the actual GitHub link you adapted from).
- Built as part of a college coursework to learn MERN stack development.
- Special thanks to libraries like React, Express, and Socket.io for enabling real-time features.

## Screenshots
(Add screenshots here if available, e.g., login page, news feed, etc.)

For any issues or questions, feel free to reach out or check the original repository.
```

### How to Apply This
1. Open your project folder in VS Code.
2. Create a new file named `README.md` in the root directory (`c:\Users\Acer\OneDrive\Desktop\mern-social-media`).
3. Paste the above content into it.
4. Save the file. You can preview it in VS Code's Markdown preview (right-click the file and select "Open Preview").

If you have an existing README, replace its content with this. Let me know if you need adjustments, such as adding specific GitHub links, more details on the news feature, or screenshots!# Social HUB - MERN Social Media Platform

## Overview
Social HUB is a full-stack social media application built using the MERN stack (MongoDB, Express.js, React.js, Node.js). It allows users to register, authenticate, create posts, interact with content (likes, comments, follows), and now includes a news feature for sharing and discussing news articles. This project was adapted from a GitHub repository as part of a college assignment to demonstrate full-stack development skills.

**Note:** This is a college project based on an open-source GitHub repository. It has been modified to include additional features like the news module for educational purposes.

## Features
- **User Authentication & Profiles**: Secure registration, login, password reset, and profile management with avatar uploads.
- **Posts & Content Sharing**: Create, edit, delete, and share posts with text, images, and videos. Includes a timeline feed and post interactions.
- **Social Interactions**: Like, comment, follow/unfollow users, and receive notifications.
- **News Feature** (New Addition): 
  - Publish and view news articles with titles, content, categories (e.g., politics, tech, sports), and images.
  - Interact with news via likes, comments, reactions (emojis), and sharing.
  - Filter news by categories, follow news sources, and save articles to folders (e.g., Saved, Current Affairs).
  - Dedicated news feed with trending topics and provider summaries.
- **Messaging**: Real-time chat with users, including voice notes and media sharing.
- **Admin Dashboard**: For admins to manage users, posts, spam reports, and audit logs.
- **Responsive Design**: Works on desktop and mobile devices with dark/light mode support.
- **Real-Time Updates**: Socket.io integration for live notifications and interactions.

## Tech Stack
- **Frontend**: React.js, Redux, Axios, Bootstrap, HTML5, CSS3, JavaScript
- **Backend**: Node.js, Express.js, JWT for authentication
- **Database**: MongoDB with Mongoose
- **Real-Time Communication**: Socket.io
- **File Uploads**: Cloudinary for image/video storage
- **Deployment**: (Optional) Can be deployed on platforms like Heroku, Vercel, or Netlify

## Installation
1. **Clone the Repository**:
   ```
   git clone https://github.com/your-username/mern-social-media.git
   cd mern-social-media
   ```

2. **Install Dependencies**:
   - For the backend (server):
     ```
     cd server
     npm install
     ```
   - For the frontend (client):
     ```
     cd client
     npm install
     ```

3. **Set Up Environment Variables**:
   - Create a `.env` file in the `server` folder with the following (replace with your values):
     ```
     MONGO_URI=your_mongodb_connection_string
     JWT_SECRET=your_jwt_secret
     CLOUDINARY_CLOUD_NAME=your_cloudinary_name
     CLOUDINARY_API_KEY=your_cloudinary_api_key
     CLOUDINARY_API_SECRET=your_cloudinary_api_secret
     CLIENT_URL=http://localhost:3000
     ```
   - Ensure MongoDB is running locally or use a cloud instance (e.g., MongoDB Atlas).

4. **Run the Application**:
   - Start the backend server:
     ```
     cd server
     npm start
     ```
   - Start the frontend client (in a new terminal):
     ```
     cd client
     npm start
     ```
   - Open your browser to `http://localhost:3000`.

## Usage
- Register or log in as a user or admin.
- Create posts, upload media, and interact with the feed.
- Explore the news section: Browse articles, filter by categories, like/comment/share, and manage saved news.
- Use the messaging feature for private chats.
- Admins can access the dashboard via `/admin` to manage the platform.

## Project Structure
```
mern-social-media/
├── client/          # React frontend
├── server/          # Node.js/Express backend
├── README.md        # This file
└── package.json     # Root dependencies (if any)
```

## Contributing
This is a college project, so contributions are not actively sought. However, for educational purposes:
- Fork the repository.
- Create a feature branch.
- Submit a pull request with detailed changes.

## License
This project is for educational use only and is based on an open-source GitHub repository. Please refer to the original repository's license for any restrictions.

## Acknowledgments
- Original project inspiration from [GitHub Repository Name/URL] (replace with the actual GitHub link you adapted from).
- Built as part of a college coursework to learn MERN stack development.
- Special thanks to libraries like React, Express, and Socket.io for enabling real-time features.

## Screenshots
(Add screenshots here if available, e.g., login page, news feed, etc.)

For any issues or questions, feel free to reach out or check the original repository.
```

### How to Apply This
1. Open your project folder in VS Code.
2. Create a new file named `README.md` in the root directory (`c:\Users\Acer\OneDrive\Desktop\mern-social-media`).
3. Paste the above content into it.
4. Save the file. You can preview it in VS Code's Markdown preview (right-click the file and select "Open Preview").

If you have an existing README, replace its content with this. Let me know if you need adjustments, such as adding specific GitHub links, more details on the news feature, or screenshots!

mern-social-media/
├── client/                    # React frontend (built with Create React App)
│   ├── public/                # Static assets (e.g., index.html, favicon)
│   ├── src/                   # Source code for React components, Redux, etc.
│   │   ├── components/        # Reusable UI components (e.g., Post, NewsFeed)
│   │   ├── pages/             # Page components (e.g., Home, Profile, News)
│   │   ├── redux/             # State management (actions, reducers for posts, news, auth)
│   │   ├── utils/             # Helpers (e.g., API calls with Axios)
│   │   └── App.js             # Main app component
│   ├── build/                 # Production build (e.g., static/js/main.44aa7246.chunk.js from your attachment)
│   └── package.json           # Frontend dependencies
├── server/                    # Node.js/Express backend
│   ├── models/                # Mongoose schemas/models (e.g., User, Post, NewsCache)
│   │   ├── newsCacheModel.js  # Active file: Model for caching news articles
│   │   ├── userModel.js       # User schema
│   │   ├── postModel.js       # Post schema
│   │   └── ...                # Other models (e.g., Comment, Notification)
│   ├── routes/                # API endpoints (e.g., auth.js, posts.js, news.js)
│   ├── controllers/           # Business logic (e.g., authController.js, newsController.js)
│   ├── middleware/            # Custom middleware (e.g., auth.js for JWT)
│   ├── config/                # Config files (e.g., database.js for MongoDB)
│   ├── utils/                 # Helpers (e.g., cloudinary for uploads)
│   ├── app.js                 # Main Express app setup
│   └── package.json           # Backend dependencies
├── .env                       # Environment variables (e.g., MongoDB URI, JWT secret)
├── README.md                  # Project documentation (updated as per previous conversation)
└── package.json               # Root-level scripts (if any)