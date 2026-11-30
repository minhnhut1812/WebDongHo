const urlParams = new URLSearchParams(window.location.search);

const id = urlParams.get("id");
const brand = urlParams.get("brand");
const type = urlParams.get("type");
const segment = urlParams.get("segment");
const image = urlParams.get("image");
const name = urlParams.get("name");
const price = urlParams.get("price");
const describe = urlParams.get("describe");

// Display the product details on the page
const productImage = document.getElementById("product-image");
const productName = document.getElementById("product-name");
const productBrand = document.getElementById("product-brand");
const productType = document.getElementById("product-type");
const productSegment = document.getElementById("product-segment");
const productPrice = document.getElementById("product-price");
const productDescribe = document.getElementById("product-describe");

productImage.src = image;
productName.innerText = name;
productBrand.innerText = brand;
productPrice.innerText = price;
productDescribe.innerText = describe;
productType.innerText = type;
productSegment.innerText = segment;


// hàm tính tiền
function addCart() {
    let sp = JSON.parse(localStorage.getItem('sp'));
    let sl = Number(document.getElementById('so').value);
    let cart = localStorage.getItem('cart') ? JSON.parse(localStorage.getItem('cart')) : [];
    let arrSP = [sp[0], sp[1], sl, sp[2]]
    let flag = false;
    for(let i = 0; i < cart.length; i++){
        if(sp[1] == cart[i][1]){
            cart[i][2] += sl
            flag = true;
        }        
    }
    if(!flag){
        cart.push(arrSP);
    }
    localStorage.setItem('cart', JSON.stringify(cart));
}

function loadCart() {
    let cart = localStorage.getItem('cart') ? JSON.parse(localStorage.getItem('cart')) : [];
    let row = '';
    let total = 0;
    let thanhTien;
    for(let i = 0; i < cart.length; i++){
        thanhTien = Number(cart[i][2])* Number(cart[i][3])
         row += '<tr><td><img src = "'+cart[i][0]+'" width = "50px"></td><td>'+cart[i][1]+'</td><td>'+cart[i][2]+'</td><td>'+cart[i][3]+'</td></tr>';
        total+= thanhTien;
    }
    document.getElementById('cart').innerHTML = row;
    document.getElementById('total').innerHTML = total;

}

function cong() {
    let sl = Number(document.getElementById('so').value);
    sl++
    document.getElementById('so').value = sl;

}

function tru() {
    let sl = Number(document.getElementById('so').value);
    if (sl > 1) {
        sl--;
    }
    document.getElementById('so').value = sl;
}
