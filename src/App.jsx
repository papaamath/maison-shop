import { BrowserRouter, Routes, Route } from "react-router-dom";
import { CartProvider } from "./context/CartContext";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import ClientRoute from "./components/ClientRoute";

import Home from "./pages/Home";
import Shop from "./pages/Shop";
import Product from "./pages/Product";
import Checkout from "./pages/Checkout";
import Confirmation from "./pages/Confirmation";
import Suivi from "./pages/Suivi";
import Login from "./pages/Login";
import Register from "./pages/Register";

import AdminLogin from "./pages/admin/Login";
import Dashboard from "./pages/admin/Dashboard";
import AdminProducts from "./pages/admin/Products";
import AdminOrders from "./pages/admin/Orders";
import AdminPromos from "./pages/admin/Promos";
import Contact from "./pages/Contact";
import Caisse from "./pages/admin/Caisse"
import Associes from "./pages/admin/Associes";
import Journal from "./pages/admin/Journal";
import StockValeur from "./pages/admin/StockValeur";
import Photocopie from "./pages/admin/Photocopie";
import Scolaire from "./pages/admin/Scolaire";
import Affiche from "./pages/admin/Affiche";
import Dettes from "./pages/admin/Dettes";
import Flocage from "./pages/admin/Flocage";
import Patrimoine from "./pages/admin/Patrimoine";
import Reliure from "./pages/admin/Reliure";
import Marges from "./pages/admin/Marges";

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <Routes>
            {/* Routes publiques */}
            <Route path="/" element={<Home />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/product/:id" element={<Product />} />
            <Route path="/suivi" element={<Suivi />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/confirmation" element={<Confirmation />} />

            {/* Routes protégées client */}
            <Route path="/checkout" element={<ClientRoute><Checkout /></ClientRoute>} />

            {/* Routes admin */}
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/admin/products" element={<ProtectedRoute><AdminProducts /></ProtectedRoute>} />
            <Route path="/admin/orders" element={<ProtectedRoute><AdminOrders /></ProtectedRoute>} />
            <Route path="/admin/promos" element={<ProtectedRoute><AdminPromos /></ProtectedRoute>} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/admin/caisse" element={<ProtectedRoute><Caisse /></ProtectedRoute>} />
            <Route path="/admin/associes" element={<ProtectedRoute><Associes /></ProtectedRoute>} />
            <Route path="/admin/journal" element={<ProtectedRoute><Journal /></ProtectedRoute>} />
            <Route path="/admin/stock" element={<ProtectedRoute><StockValeur /></ProtectedRoute>} />
            <Route path="/admin/photocopie" element={<ProtectedRoute><Photocopie /></ProtectedRoute>} />
            <Route path="/admin/scolaire" element={<ProtectedRoute><Scolaire /></ProtectedRoute>} />
            <Route path="/admin/affiche" element={<ProtectedRoute><Affiche /></ProtectedRoute>} />
            <Route path="/admin/dettes" element={<ProtectedRoute><Dettes /></ProtectedRoute>} />
            <Route path="/admin/flocage" element={<ProtectedRoute><Flocage /></ProtectedRoute>} />
            <Route path="/admin/patrimoine" element={<ProtectedRoute><Patrimoine /></ProtectedRoute>} />
            <Route path="/admin/reliure" element={<ProtectedRoute><Reliure /></ProtectedRoute>} />
            <Route path="/admin/marges" element={<ProtectedRoute><Marges /></ProtectedRoute>} />
            
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}