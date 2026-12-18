package bakong

import "testing"

func TestGenerateIndividualKHQR_MatchesOfficialSDK(t *testing.T) {
	res, err := GenerateIndividualKHQR(IndividualRequest{
		BakongAccountID: "test_shop@aba",
		MerchantName:    "AUTOCAR DRIVEX",
		MerchantCity:    "Phnom Penh",
		Currency:        "USD",
		Amount:          1000,
		BillNumber:      "VH-202612-12345",
		StoreLabel:      "AUTOCAR DRIVEX",
		CreatedMs:       1797574830317,
		ExpirationMs:    1800000000000,
	})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	wantQR := "00020101021229170013test_shop@aba520459995303840540410005802KH5914AUTOCAR DRIVEX6010Phnom Penh62370115VH-202612-123450314AUTOCAR DRIVEX9934001317975748303170113180000000000063045AC9"
	wantMD5 := "3dcd5ba9999be88a6126c09686205162"

	if res.QR != wantQR {
		t.Fatalf("QR mismatch:\ngot:  %s\nwant: %s", res.QR, wantQR)
	}
	if res.MD5 != wantMD5 {
		t.Fatalf("MD5 mismatch:\ngot:  %s\nwant: %s", res.MD5, wantMD5)
	}
}

func TestGenerateIndividualKHQR_WithAccountInformation(t *testing.T) {
	res, err := GenerateIndividualKHQR(IndividualRequest{
		BakongAccountID:    "cadikhppxxx@cadi",
		MerchantName:       "AUTOCAR DRIVEX",
		MerchantCity:       "Phnom Penh",
		AccountInformation: "0973145375",
		Currency:           "USD",
		Amount:             1,
		BillNumber:         "VH-TEST-01",
		StoreLabel:         "AUTOCAR DRIVEX",
		CreatedMs:          1797575750814,
		ExpirationMs:       1800000000000,
	})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	wantQR := "00020101021229340016cadikhppxxx@cadi01100973145375520459995303840540115802KH5914AUTOCAR DRIVEX6010Phnom Penh62320110VH-TEST-010314AUTOCAR DRIVEX99340013179757575081401131800000000000630428F1"
	wantMD5 := "f76c91792c8661a8d7e18789c859ae1b"

	if res.QR != wantQR {
		t.Fatalf("QR mismatch:\ngot:  %s\nwant: %s", res.QR, wantQR)
	}
	if res.MD5 != wantMD5 {
		t.Fatalf("MD5 mismatch:\ngot:  %s\nwant: %s", res.MD5, wantMD5)
	}
}

