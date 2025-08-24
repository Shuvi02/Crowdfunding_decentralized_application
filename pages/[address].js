import styled from "styled-components";
import Image from "next/image";
import {ethers} from 'ethers';
import CampaignFactory from '../artifacts/contracts/Campaign.sol/CampaignFactory.json'
import Campaign from '../artifacts/contracts/Campaign.sol/Campaign.json'
import { useEffect, useState } from "react";



export default function Detail({ Data, DonationsData }) {
  const [mydonations, setMydonations] = useState([]);
  const [story, setStory] = useState('');
  const [amount, setAmount] = useState('');
  const [change, setChange] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Request user accounts
        await window.ethereum.request({ method: 'eth_requestAccounts' });
        const provider = new ethers.providers.Web3Provider(window.ethereum);
        const signer = provider.getSigner();
        const Address = await signer.getAddress();

        // Fetch story data
        const storyResponse = await fetch(Data.storyUrl);
        const storyData = await storyResponse.text();
        setStory(storyData);

        // Fetch past donations
        const contract = new ethers.Contract(Data.address, Campaign.abi, provider);
        const MyDonations = contract.filters.donated(Address);
        const MyAllDonations = await contract.queryFilter(MyDonations);
        const pastDonationsData = MyAllDonations.map((e) => ({
          donar: e.args.donar,
          amount: ethers.utils.formatEther(e.args.amount),
          timestamp: parseInt(e.args.timestamp),
        }));
        setMydonations(pastDonationsData);
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    };

    fetchData();
  }, [Data, change]);

  const DonateFunds = async () => {
    try {
      await window.ethereum.request({ method: 'eth_requestAccounts' });
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const signer = provider.getSigner();
      const contract = new ethers.Contract(Data.address, Campaign.abi, signer);
      const transaction = await contract.donate({ value: ethers.utils.parseEther(amount) });
      await transaction.wait();
      setChange(!change); // Toggle change state to trigger useEffect
      setAmount('');
    } catch (error) {
      console.error("Error donating funds:", error);
    }
  };

  return (
    <DetailWrapper>
      {/* Left container */}
      <LeftContainer>
        {/* Image section */}
        <ImageSection>
          <Image
            alt="crowdfunding.dapp"
            layout="fill"
                objectFit="cover"
           
            src={Data.image}
            priority={true}
          />
        </ImageSection>
        {/* Story text */}
        <Text className={styled.div`margin-top: 10px;`}>{story}</Text>
      </LeftContainer>

      {/* Right container */}
      <RightContainer>
        {/* Title */}
        <Title>{Data.title}</Title>

        {/* Donate section */}
        <DonateSection>
          <Input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            type="number"
            placeholder="Enter Amount To Donate"
          />
          <Donate onClick={DonateFunds}>Donate</Donate>
        </DonateSection>

        {/* Funds data */}
        <FundsData>
          <Funds>
            <FundText>Required Amount</FundText>
            <FundText>{Data.requiredAmount} Matic</FundText>
          </Funds>
          <Funds>
            <FundText>Received Amount</FundText>
            <FundText>{Data.receivedAmount} Matic</FundText>
          </Funds>
        </FundsData>

<Donated>
  <LiveDonation>
    <DonationTitle>Recent Donation</DonationTitle>
    {/* Check if DonationsData is available before mapping */}
    {DonationsData && DonationsData.length > 0 ? (
      DonationsData.map((e) => {
        console.log("Recent Donation:", e); // Log the donation object
        return (
          <Donation key={e.timestamp}>
            <DonationData>{e.donar.slice(0, 6)}...{e.donar.slice(-6)}</DonationData>
            <DonationData>{e.amount} Matic</DonationData>
            <DonationData>{new Date(e.timestamp * 1000).toLocaleString()}</DonationData>
          </Donation>
        );
      })
    ) : (
      <p>No recent donations</p>
    )}
  </LiveDonation>
  <MyDonation>
    <DonationTitle>My Past Donations</DonationTitle>
    {mydonations && mydonations.length > 0 ? (
      mydonations.map((donation, index) => {
        console.log("Past Donation:", donation); // Log the donation object
        return (
          <Donation key={index}>
            {donation && donation.donar && donation.amount && donation.timestamp && (
              <>
                <DonationData>{donation.donar.slice(0, 6)}...{donation.donar.slice(-6)}</DonationData>
                <DonationData>{donation.amount} Matic</DonationData>
                <DonationData>{new Date(donation.timestamp * 1000).toLocaleString()}</DonationData>
              </>
            )}
          </Donation>
        );
      })
    ) : (
      <p>No past donations</p>
    )}
  </MyDonation>
</Donated>



      </RightContainer>
    </DetailWrapper>
  );
}

export async function getStaticPaths() {
  const provider = new ethers.providers.JsonRpcProvider(
    process.env.NEXT_PUBLIC_RPC_URL
  );

  const contract = new ethers.Contract(
    process.env.NEXT_PUBLIC_ADDRESS,
    CampaignFactory.abi,
    provider
  );

  const getAllCampaigns = contract.filters.campaignCreated();
  const AllCampaigns = await contract.queryFilter(getAllCampaigns);

  return {
    paths: AllCampaigns.map((e) => ({
        params: {
          address: e.args.campaignAddress.toString(),
        }
    })),
    fallback: "blocking"
  }
}

export async function getStaticProps(context) {
  try {
  const provider = new ethers.providers.JsonRpcProvider(
    process.env.NEXT_PUBLIC_RPC_URL
  );

  const contract = new ethers.Contract(
    context.params.address,
    Campaign.abi,
    provider
  );

  const title = await contract.title();
  const requiredAmount = await contract.requiredAmount();
  const image = await contract.image();
  const storyUrl = await contract.story();
  const owner = await contract.owner();
  const receivedAmount = await contract.receivedAmount();

  const Donations = contract.filters.donated();
  const AllDonations = await contract.queryFilter(Donations);


  const Data = {
      address: context.params.address,
      title, 
      requiredAmount: ethers.utils.formatEther(requiredAmount), 
      image, 
      receivedAmount: ethers.utils.formatEther(receivedAmount), 
      storyUrl, 
      owner,
  }

  const DonationsData =  AllDonations.map((e) => {
    if (e.args && e.args.donar && e.args.amount && e.args.timestamp) {

    return {
      donar: e.args.donar,
      amount: ethers.utils.formatEther(e.args.amount),
      timestamp : parseInt(e.args.timestamp)
  }}
else {
  console.error("Invalid donation data:", e.args);
        return null; // Or any default value you prefer
      }
    }).filter(Boolean); // Filter out any null values
  return {
    props: {
      Data,
      DonationsData
    },
    revalidate: 10
  };
} catch (error) {
  console.error("Error fetching data:", error);
  return {
    props: {
      Data: {},
      DonationsData: []
    },
    revalidate: 10
  };
}
}



const DetailWrapper = styled.div`
  display: flex;
  justify-content: space-between;
  padding: 20px;
  width: 98%;
`;
const LeftContainer = styled.div`
  width: 45%;
`;
const RightContainer = styled.div`
  width: 50%;
`;
const ImageSection = styled.div`
  width: 100%;
  position: relative;
  height: 350px;
`;
const Text = styled.p`
  font-family: "Roboto";
  font-size: large;
  color: ${(props) => props.theme.color};
  text-align: justify;
`;
const Title = styled.h1`
  padding: 0;
  margin: 0;
  font-family: "Poppins";
  font-size: x-large;
  color: ${(props) => props.theme.color};
`;
const DonateSection = styled.div`
  display: flex;
  width: 100%;
  justify-content: space-between;
  align-items: center;
  margin-top: 10px;
`;
const Input = styled.input`
  padding: 8px 15px;
  background-color: ${(props) => props.theme.bgDiv};
  color: ${(props) => props.theme.color};
  border: none;
  border-radius: 8px;
  outline: none;
  font-size: large;
  width: 40%;
  height: 40px;
`;
const Donate = styled.button`
  display: flex;
  justify-content: center;
  width: 40%;
  padding: 15px;
  color: white;
  background-color: #00b712;
  background-image: linear-gradient(180deg, #00b712 0%, #5aff15 80%);
  border: none;
  cursor: pointer;
  font-weight: bold;
  border-radius: 8px;
  font-size: large;
`;
const FundsData = styled.div`
  width: 100%;
  display: flex;
  justify-content: space-between;
  margin-top: 10px;
`;
const Funds = styled.div`
  width: 45%;
  background-color: ${(props) => props.theme.bgDiv};
  padding: 8px;
  border-radius: 8px;
  text-align: center;
`;
const FundText = styled.p`
  margin: 2px;
  padding: 0;
  font-family: "Poppins";
  font-size: normal;
`;
const Donated = styled.div`
  height: 280px;
  margin-top: 15px;
  background-color: ${(props) => props.theme.bgDiv};
`;
const LiveDonation = styled.div`
  height: 65%;
  overflow-y: auto;
`;
const MyDonation = styled.div`
  height: 35%;
  overflow-y: auto;
`;
const DonationTitle = styled.div`
  font-family: "Roboto";
  font-size: x-small;
  text-transform: uppercase;
  padding: 4px;
  text-align: center;
  background-color: #4cd137;
`;
const Donation = styled.div`
  display: flex;
  justify-content: space-between;
  margin-top: 4px;
  background-color: ${(props) => props.theme.bgSubDiv};
  padding: 4px 8px;
`;
const DonationData = styled.p`
  color: ${(props) => props.theme.color};
  font-family: "Roboto";
  font-size: large;
  margin: 0;
  padding: 0;
`;

