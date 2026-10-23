import { FaInstagram } from "react-icons/fa"; 
import { FaTiktok } from "react-icons/fa";
import { FaWhatsapp } from "react-icons/fa";

export default function FooterTemplate(){
    return(
        <footer className="footerCrystalV1">
        <section>
          <h2>Um produto da Limintso-Web Convites</h2>
          <img src="/logo.png" alt="" />
        </section>

        <div>
          <a href="https://www.instagram.com/limintso/"><FaInstagram/></a>
          <a href="https://www.tiktok.com/@limintso"><FaTiktok/></a>
          <a href="https://wa.me/message/5YI43V7GBNXAM1"><FaWhatsapp /></a>
        </div>
      </footer>
    )
}