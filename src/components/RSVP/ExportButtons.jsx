import { useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Chart as ChartJS, BarElement,BarController, CategoryScale, LinearScale, Title, Tooltip, Legend } from 'chart.js';
import { Bar } from 'react-chartjs-2';
import './ExportButtons.css';

ChartJS.register(BarElement, BarController, CategoryScale, LinearScale, Title, Tooltip, Legend);

function ExportButtons({ guests }) {
  const [generating, setGenerating] = useState(false);

  // Função para carregar a imagem do logotipo
  const loadImage = (url) => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.src = url;
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to load logo image'));
    });
  };

  // Função para gerar PDF da lista de check-ins


  // Função para gerar relatório de check-ins
  const exportCheckInReport = async () => {
    setGenerating(true);
    const doc = new jsPDF();
    
    try {
      // Adicionar logotipo
      const logoUrl = '/logo.png';
      const logo = await loadImage(logoUrl);
      doc.addImage(logo, 'PNG', 20, 10, 50, 20); // Ajuste as dimensões conforme necessário
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(16);
      doc.text('Relatório de RSVP', 20, 40);
      
      // Estatísticas gerais
      const checkedInGuests = guests.filter(guest => guest.checkin);
      const totalCheckedIn = checkedInGuests.length;
      const totalGuests = guests.length;
      const percentage = ((totalCheckedIn / totalGuests) * 100).toFixed(2);
      
      doc.setFontSize(12);
      doc.text(`Total de Convidados: ${totalGuests}`, 20, 55);
      doc.text(`Convidados Presentes: ${totalCheckedIn} (${percentage}%)`, 20, 65);
      
      // Tabela de check-ins
      const tableData = checkedInGuests.map(guest => [
        guest.nome,
        guest.mesa_name || 'Não atribuída',
        new Date(guest.checkin_time).toLocaleString(),
      ]);
      
      autoTable(doc, {
        startY: 75,
        head: [['Nome', 'Mesa', 'Horário do Check-in']],
        body: tableData,
        theme: 'striped',
        headStyles: { fillColor: [212, 160, 23] },
        styles: { fontSize: 10, cellPadding: 3 },
      });
      
      // Análise de horários de pico
      const checkInTimes = checkedInGuests.map(guest => new Date(guest.checkin_time).getHours());
      const hours = Array(24).fill(0);
      checkInTimes.forEach(hour => hours[hour]++);
      
      const peakHour = hours.indexOf(Math.max(...hours));
      const peakCount = Math.max(...hours);
      
      doc.setFontSize(12);
      doc.text('Análise de Horários de Pico', 20, doc.lastAutoTable.finalY + 20);
      doc.setFontSize(10);
      doc.text(`Horário de Pico: ${peakHour}:00 - ${peakHour + 1}:00 (${peakCount} check-ins)`, 20, doc.lastAutoTable.finalY + 30);
      
      // Gerar gráfico de check-ins por hora
      const canvas = document.createElement('canvas');
      canvas.width = 600;
      canvas.height = 300;
      canvas.style.visibility = 'hidden';
      document.body.appendChild(canvas);
      
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Failed to get canvas 2D context');
      }
      
      const chartData = {
        labels: Array.from({ length: 24 }, (_, i) => `${i}:00`),
        datasets: [{
          label: 'Check-ins por Hora',
          data: hours,
          backgroundColor: 'rgba(212, 160, 23, 0.6)',
          borderColor: 'rgba(212, 160, 23, 1)',
          borderWidth: 1,
        }],
      };
      
      await new Promise((resolve, reject) => {
        try {
          new ChartJS(ctx, {
            type: 'bar',
            data: chartData,
            options: {
              plugins: { title: { display: true, text: 'Distribuição de Check-ins por Hora' } },
              scales: {
                y: { beginAtZero: true, title: { display: true, text: 'Número de Check-ins' } },
                x: { title: { display: true, text: 'Hora do Dia' } },
              },
              animation: false,
            },
          });
          setTimeout(resolve, 100);
        } catch (error) {
          reject(error);
        }
      });
      
      const imgData = canvas.toDataURL('image/png');
      if (!imgData || imgData === 'data:,') {
        throw new Error('Failed to generate chart image');
      }
      
      doc.addImage(imgData, 'PNG', 20, doc.lastAutoTable.finalY + 40, 170, 85);
      
      document.body.removeChild(canvas);
      
      doc.save('relatorio_rsvp.pdf');
    } catch (error) {
      console.error('Error generating report:', error);
      alert('Ocorreu um erro ao gerar o relatório. Verifique o console para mais detalhes.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="export-buttons">
    
      <button
        className="export-button"
        onClick={exportCheckInReport}
        disabled={generating}
      >
        <span>Exportar Relatório de RSVP</span>
        <div className="button-shine"></div>
      </button>
    </div>
  );
}

export default ExportButtons;