import React from 'react';
import styled from 'styled-components';
import DadosCasamento from '../DadosCasamento/DadosCasamento';
import "./Content.css"
import DadosNoivos from '../DadosNoivos/DadosNoivos';
import Convidados from '../Convidados/Convidados';
import DetalhesCasamento from '../DetalhesCasamento/DetalhesCasamento';
import SiteCasamento from '../SiteCasamento/SiteCasamento';
import RSVP from '../RSVP/RSVP';

const ContentContainer = styled.div`
  padding: 20px;

`;

const Content = ({ section }) => {
  return (
    <ContentContainer className="contentContainer">
      {section === 'dashboard' && <DadosCasamento/>}
      {section === 'protagonistas' && <DadosNoivos/>}
      {section === 'convidados' && <Convidados/>}
      {section === 'detalhesEvento' && <DetalhesCasamento/>}
      {section === 'convite' && <SiteCasamento/>}
      {section === 'rsvp' && <RSVP/>}
      
    </ContentContainer>
  );
};

export default Content;
