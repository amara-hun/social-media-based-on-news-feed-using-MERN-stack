import React from 'react';
import { useSelector } from "react-redux";

import Posts from '../components/home/Posts';
import RightSideBar from "../components/home/RightSideBar";
import NewsFeed from "../components/home/NewsFeed";

import LoadIcon from '../images/loading.gif'


const Home = () => {
  const { homePosts } = useSelector(state => state);
    return (
      <div className="home row mx-0 home_split_layout">
        <div className="col-md-8 home_left_column">
          <div className="home_scroll_panel">
            {homePosts.loading ? (
              <img src={LoadIcon} alt="loading" className="d-block mx-auto" />
            ) : (homePosts.result === 0 ? <h2 className="text-center">No Post</h2> :<Posts />
            )}
            <NewsFeed />
          </div>
        </div>

        <div className="col-md-4 home_right_column">
          <div className="home_scroll_panel">
            <RightSideBar />
          </div>
        </div>
      </div>
    );
}

export default Home;
