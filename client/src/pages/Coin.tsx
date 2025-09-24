
import { useParams, useLocation } from "wouter";
import { useEffect } from "react";

export default function Coin() {
  const { contractAddress } = useParams();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (contractAddress) {
      // Redirect to the new CoinDetails page
      setLocation(`/token/${contractAddress}`);
    }
  }, [contractAddress, setLocation]);

  return null;
}
