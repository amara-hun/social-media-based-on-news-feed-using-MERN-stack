import axios from 'axios';

const axiosConfig = (token) => ({
  withCredentials: true,
  headers: { Authorization: token }
});

export const getDataAPI = async (url,token) => {
    const res = await axios.get(`http://localhost:8080/api/${url}`, axiosConfig(token));
    return res;
}

export const postDataAPI = async (url, post, token) => {
  const res = await axios.post(`http://localhost:8080/api/${url}`, post, axiosConfig(token));
  return res;
};

export const putDataAPI = async (url, post, token) => {
  const res = await axios.put(`http://localhost:8080/api/${url}`, post, axiosConfig(token));
  return res;
};

export const patchDataAPI = async (url, post, token) => {
  const res = await axios.patch(`http://localhost:8080/api/${url}`, post, axiosConfig(token));
  return res;
};

export const deleteDataAPI = async (url, token) => {
  const res = await axios.delete(`http://localhost:8080/api/${url}`, axiosConfig(token));
  return res;
};
