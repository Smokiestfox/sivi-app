const rooms = [
  {
    title: "Phòng riêng gần trạm xe buýt", area: "Linh Trung", rent: 1800000,
    size: 18, description: "Phòng có cửa sổ, chỗ để xe và bàn học. Giá minh họa chưa gồm điện nước.",
  },
  {
    title: "Tìm bạn ở ghép gần KTX Khu B", area: "Đông Hòa", rent: 1400000,
    size: 24, description: "Chi phí minh họa tính theo một người. Phòng có bếp nhỏ dùng chung.",
  },
  {
    title: "Phòng có gác gần trung tâm Dĩ An", area: "Dĩ An", rent: 2800000,
    size: 26, description: "Phòng có gác và khu vực nấu ăn. Mức giá minh họa tính cho cả phòng.",
  },
];
const form = document.querySelector("#room-filters");
const results = document.querySelector("#room-results");
const count = document.querySelector("#result-count");
const currency = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });

function renderRooms() {
  const { area, budget } = Object.fromEntries(new FormData(form));
  const matches = rooms.filter(room => (!area || room.area === area) && (!budget || room.rent <= Number(budget)));

  count.textContent = matches.length
    ? `${matches.length} tin minh họa phù hợp`
    : "Không có tin mẫu phù hợp. Thử tăng ngân sách hoặc chọn khu vực khác.";

  results.replaceChildren(...matches.map(room => {
    const card = document.createElement("article");
    card.className = "demo-card";
    card.innerHTML = '<p class="feature-label"></p><h2></h2><p class="rent"></p><details><summary>Xem chi tiết</summary><p></p></details>';
    card.querySelector(".feature-label").textContent = room.area;
    card.querySelector("h2").textContent = room.title;
    card.querySelector(".rent").textContent = `${currency.format(room.rent)}/tháng · ${room.size} m²`;
    card.querySelector("details p").textContent = room.description;
    return card;
  }));
}

form.addEventListener("change", renderRooms);
form.addEventListener("reset", event => {
  event.preventDefault();
  form.elements.area.value = "";
  form.elements.budget.value = "";
  renderRooms();
});
renderRooms();
