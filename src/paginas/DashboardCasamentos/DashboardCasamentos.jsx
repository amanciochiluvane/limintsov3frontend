import React, { useState } from 'react';
import styled from 'styled-components';
import Sidebar from '../../components/Sidebar/Sidebar';
import Content from "../../components/Content/Content"
import Header from "../../components/Header/Header"


const DashboardContainer = styled.div`
  display: flex;
`; 

const DashboardCasamentos = () => {
  const [section, setSection] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const toggleSidebar = () => {

    setSidebarOpen(!sidebarOpen);

  };

  return (
    <>
    <Header toggleSidebar={toggleSidebar}/>
    <DashboardContainer>
      <Sidebar setSection={setSection} activeSection={section} 
       isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}/>
      <Content section={section} />
    </DashboardContainer>
    </>
  );
};

export default DashboardCasamentos;
