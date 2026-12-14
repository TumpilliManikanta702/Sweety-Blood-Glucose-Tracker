import api from './api';

export async function getReadings(params = {}) {
  const { data } = await api.get('/readings', { params });
  return data;
}

export async function createReading(payload) {
  const { data } = await api.post('/readings', payload);
  return data;
}

export async function updateReading(id, payload) {
  const { data } = await api.put(`/readings/${id}`, payload);
  return data;
}

export async function deleteReading(id) {
  const { data } = await api.delete(`/readings/${id}`);
  return data;
}
