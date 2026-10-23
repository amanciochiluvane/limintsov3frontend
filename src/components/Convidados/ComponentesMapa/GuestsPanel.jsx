import { useState } from "react";
import { FaUserAlt, FaUserFriends, FaTimes, FaSearch } from "react-icons/fa";
import { motion } from "framer-motion";

export default function GuestsPanel({ availableGuests, handleAssignGuest, showGuestsPanel, setShowGuestsPanel, selectedTable }) {
  const [guestSearchTerm, setGuestSearchTerm] = useState("");

  const filteredGuests = availableGuests.filter(guest =>
    guest.nome.toLowerCase().includes(guestSearchTerm.toLowerCase())
  );

  return (
    <motion.div
      className={`guests-panel full-screen-guests ${showGuestsPanel ? "visible" : "hidden"}`}
      initial={{ x: "-100%" }}
      animate={{ x: showGuestsPanel ? 0 : "-100%" }}
      transition={{ duration: 0.3 }}
    >
      <div className="panel-header">
        <h3>Convidados Sem Mesa</h3>
        <span className="badge">{filteredGuests.length}</span>
        <button className="close-panel-btn" onClick={() => setShowGuestsPanel(false)}>
          <FaTimes />
        </button>
      </div>
      <div className="search-boxGUEST">
        <input
          type="text"
          placeholder="Buscar convidado..."
          value={guestSearchTerm}
          onChange={(e) => setGuestSearchTerm(e.target.value)}
        />
        <FaSearch className="search-iconGUEST" />
      </div>
      <div className="guests-list">
        {filteredGuests.length > 0 ? (
          filteredGuests.map((guest) => (
            <motion.div
              key={guest.id}
              className="guest-item"
              onClick={() => handleAssignGuest(guest)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              style={{ cursor: "pointer" }}
            >
              <div className="guest-avatar">
                <FaUserAlt />
              </div>
              <div className="guest-info">
                <span className="guest-name">{guest.nome}</span>
                <span className="guest-people">
                  <FaUserFriends /> {guest.validade || 1}
                </span>
              </div>
            </motion.div>
          ))
        ) : (
          <div className="empty-state">
            {guestSearchTerm ? (
              <p>Nenhum convidado encontrado para "{guestSearchTerm}"</p>
            ) : (
              <p>Todos os convidados estão alocados 🎉</p>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}