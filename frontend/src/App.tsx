import { Routes, Route, Navigate } from 'react-router-dom';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import CRMLayout from './pages/CRMLayout';
import Dashboard from './pages/crm/Dashboard';
import Tasks from './pages/crm/Tasks';
import Clients from './pages/crm/Clients';
import Staff from './pages/crm/Staff';
import Products from './pages/crm/Products';
import Warehouse from './pages/crm/Warehouse';
import Reports from './pages/crm/Reports';
import Integration from './pages/crm/Integration';
import Profile from './pages/crm/Profile';
import Settings from './pages/crm/Settings';
import Help from './pages/crm/Help';
import TestDaData from './pages/TestDaData';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/test" element={<TestDaData />} />
      <Route path="/crm" element={<CRMLayout />}>
        <Route index element={<Navigate to="/crm/dashboard" />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="tasks" element={<Tasks />} />
        <Route path="clients" element={<Clients />} />
        <Route path="staff" element={<Staff />} />
        <Route path="products" element={<Products />} />
        <Route path="warehouse" element={<Warehouse />} />
        <Route path="reports" element={<Reports />} />
        <Route path="integration" element={<Integration />} />
        <Route path="profile" element={<Profile />} />
        <Route path="settings" element={<Settings />} />
        <Route path="help" element={<Help />} />
      </Route>
    </Routes>
  );
}